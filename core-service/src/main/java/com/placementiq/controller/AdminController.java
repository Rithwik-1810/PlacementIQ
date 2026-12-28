package com.placementiq.controller;

import com.placementiq.model.InterviewExperience;
import com.placementiq.model.User;
import com.placementiq.repository.ExperienceRepository;
import com.placementiq.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class AdminController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ExperienceRepository experienceRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private Map<String, Object> toTpoDto(User u, List<InterviewExperience> allExps) {
        long drives = allExps.stream()
                .filter(e -> "On-Campus".equalsIgnoreCase(e.getInterviewType()))
                .count();
        long verified = allExps.stream()
                .filter(InterviewExperience::isVerified)
                .count();

        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", u.getId());
        dto.put("college", u.getCollege());
        dto.put("campusCode", u.getCampusCode() != null ? u.getCampusCode() : "CAMPUS-TPO");
        dto.put("coordinatorName", u.getName());
        dto.put("email", u.getEmail());
        dto.put("status", u.getApprovalStatus() != null ? u.getApprovalStatus() : "PENDING_APPROVAL");
        dto.put("studentCount", u.getStudentCount() != null ? u.getStudentCount() : 0);
        dto.put("onCampusDrives", drives);
        dto.put("verifiedOffers", verified);
        dto.put("onboardedDate", u.getCreatedAt() != null ? u.getCreatedAt().toLocalDate().toString() : "");
        dto.put("lastActive", "ACTIVE".equalsIgnoreCase(u.getApprovalStatus()) ? "Verified" : "Awaiting Admin Review");
        return dto;
    }

    @GetMapping("/admin/colleges")
    public List<Map<String, Object>> listCollegeTpos() {
        List<User> tpos = userRepository.findByRoleOrderByCreatedAtDesc("COLLEGE_TPO");
        List<InterviewExperience> exps = experienceRepository.findAll();
        List<Map<String, Object>> result = new ArrayList<>();
        for (User u : tpos) {
            result.add(toTpoDto(u, exps));
        }
        return result;
    }

    @PostMapping("/admin/colleges")
    public ResponseEntity<?> onboardCollegeTpo(@RequestBody Map<String, Object> body) {
        String email = body.get("email") instanceof String s ? s.trim() : null;
        String college = body.get("college") instanceof String s ? s.trim() : null;
        String coordinatorName = body.get("coordinatorName") instanceof String s ? s.trim() : null;
        String campusCode = body.get("campusCode") instanceof String s ? s.trim() : null;
        String password = body.get("password") instanceof String s ? s : "password123";
        Integer studentCount = body.get("studentCount") instanceof Number n ? n.intValue() : 1200;

        if (email == null || email.isBlank() || college == null || college.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "College and email are required"));
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already registered"));
        }

        User tpo = new User();
        tpo.setName(coordinatorName != null && !coordinatorName.isBlank() ? coordinatorName : college + " Placement Cell");
        tpo.setEmail(email);
        tpo.setPassword(passwordEncoder.encode(password));
        tpo.setRole("COLLEGE_TPO");
        tpo.setApprovalStatus("ACTIVE");
        tpo.setCollege(college);
        tpo.setCampusCode(campusCode != null && !campusCode.isBlank()
                ? campusCode
                : college.substring(0, Math.min(4, college.length())).toUpperCase() + "-TPO");
        tpo.setBranch("Training & Placement Office");
        tpo.setTargetRole("Head of Campus Placement Cell");
        tpo.setStudentCount(studentCount);
        tpo.setBadge("Official Campus TPO");
        tpo.setProvider("local");
        tpo.setAvatar("https://api.dicebear.com/7.x/identicon/svg?seed=" + email);

        User saved = userRepository.save(tpo);
        return ResponseEntity.status(HttpStatus.CREATED).body(toTpoDto(saved, experienceRepository.findAll()));
    }

    @PutMapping("/admin/colleges/{id}/status")
    public ResponseEntity<?> updateCollegeStatus(@PathVariable Long id, @RequestBody Map<String, String> body) {
        String newStatus = body.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Status is required"));
        }
        Optional<User> opt = userRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User u = opt.get();
        u.setApprovalStatus(newStatus.toUpperCase());
        if ("ACTIVE".equalsIgnoreCase(newStatus)) {
            u.setBadge("Official Campus TPO");
        } else if ("REJECTED".equalsIgnoreCase(newStatus)) {
            u.setBadge("Rejected");
        } else if ("SUSPENDED".equalsIgnoreCase(newStatus)) {
            u.setBadge("Suspended");
        }
        User saved = userRepository.save(u);
        return ResponseEntity.ok(toTpoDto(saved, experienceRepository.findAll()));
    }

    @DeleteMapping("/admin/colleges/{id}")
    public ResponseEntity<?> deleteCollegeTpo(@PathVariable Long id) {
        if (!userRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        userRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("deleted", true));
    }

    @GetMapping("/colleges")
    public List<Map<String, Object>> getVerifiedColleges() {
        List<User> activeTpos = userRepository.findByRoleAndApprovalStatus("COLLEGE_TPO", "ACTIVE");
        List<Map<String, Object>> out = new ArrayList<>();
        for (User u : activeTpos) {
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("id", u.getId());
            item.put("college", u.getCollege());
            item.put("campusCode", u.getCampusCode());
            item.put("coordinatorName", u.getName());
            item.put("verified", true);
            out.add(item);
        }
        return out;
    }

    @GetMapping("/users/leaderboard")
    public List<User> getLeaderboardUsers() {
        return userRepository.findAllByOrderByPointsForCommunityVerificationDesc().stream()
                .filter(u -> !"SUPER_ADMIN".equalsIgnoreCase(u.getRole()))
                .toList();
    }
}
