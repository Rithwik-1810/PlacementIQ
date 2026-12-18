package com.placementiq.controller;

import com.placementiq.model.InterviewExperience;
import com.placementiq.model.QuestionItem;
import com.placementiq.repository.ExperienceRepository;
import com.placementiq.service.AiIndexingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class ExperienceController {

    @Autowired
    private ExperienceRepository experienceRepository;

    @Autowired
    private AiIndexingService aiIndexingService;

    @Value("${placementiq.verification.threshold:5}")
    private int verificationThreshold;

    @GetMapping("/experiences")
    public List<InterviewExperience> getAllExperiences() {
        return experienceRepository.findAll();
    }

    @PostMapping("/experiences")
    public InterviewExperience createExperience(@RequestBody InterviewExperience experience) {
        if (experience.getStatus() == null || experience.getStatus().isBlank()) {
            experience.setStatus("PENDING");
            experience.setVerified(false);
        } else if ("VERIFIED".equalsIgnoreCase(experience.getStatus())) {
            experience.setVerified(true);
        }

        InterviewExperience saved = experienceRepository.save(experience);
        aiIndexingService.indexExperienceAsync(saved);
        return saved;
    }

    @PostMapping("/experiences/{id}/vote")
    public ResponseEntity<InterviewExperience> voteExperience(
            @PathVariable Long id, 
            @RequestParam(defaultValue = "up") String type) {
        
        Optional<InterviewExperience> optional = experienceRepository.findById(id);
        if (optional.isPresent()) {
            InterviewExperience exp = optional.get();
            if ("up".equalsIgnoreCase(type)) {
                exp.setUpvotes(exp.getUpvotes() + 1);
            } else if ("down".equalsIgnoreCase(type)) {
                exp.setDownvotes(exp.getDownvotes() + 1);
            }

            int netVotes = exp.getUpvotes() - exp.getDownvotes();
            boolean newlyVerified = !exp.isVerified() && netVotes >= verificationThreshold;
            if (newlyVerified) {
                exp.setVerified(true);
                exp.setStatus("VERIFIED");
            }

            InterviewExperience saved = experienceRepository.save(exp);
            if (newlyVerified) {
                aiIndexingService.indexExperienceAsync(saved);
            }
            return ResponseEntity.ok(saved);
        }
        
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/analytics/summary")
    public Map<String, Object> getAnalyticsSummary() {
        List<InterviewExperience> all = experienceRepository.findAll();
        long verifiedCount = all.stream().filter(InterviewExperience::isVerified).count();
        long companiesCount = all.stream()
                .map(InterviewExperience::getCompany)
                .filter(Objects::nonNull)
                .distinct()
                .count();
        long totalQuestions = all.stream()
                .mapToLong(e -> e.getQuestions() != null ? e.getQuestions().size() : 0)
                .sum();
        double avgCtc = all.stream()
                .map(InterviewExperience::getCtcLpa)
                .filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue)
                .average()
                .orElse(0.0);
        String topCompany = all.stream()
                .filter(e -> e.getCompany() != null)
                .collect(java.util.stream.Collectors.groupingBy(InterviewExperience::getCompany, java.util.stream.Collectors.counting()))
                .entrySet().stream()
                .max(Map.Entry.comparingByValue())
                .map(Map.Entry::getKey)
                .orElse("N/A");

        Map<String, Object> summary = new HashMap<>();
        summary.put("verifiedExperiences", verifiedCount);
        summary.put("companiesTracked", companiesCount);
        summary.put("activeStudents", all.size());
        summary.put("totalQuestions", totalQuestions);
        summary.put("avgPackageLpa", Math.round(avgCtc * 10.0) / 10.0);
        summary.put("topHiringCompany", topCompany);
        return summary;
    }
}
