package com.placementiq.service;

import com.placementiq.model.InterviewExperience;
import com.placementiq.model.QuestionItem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Coordinates vector indexing with the Python FastAPI ai-service whenever
 * an interview experience becomes verified.
 */
@Service
public class AiIndexingService {

    private static final Logger log = LoggerFactory.getLogger(AiIndexingService.class);

    private final RestClient restClient;

    public AiIndexingService(@Value("${ai.service.url:http://localhost:8000}") String aiServiceUrl) {
        this.restClient = RestClient.builder()
                .baseUrl(aiServiceUrl)
                .build();
    }

    /**
     * Asynchronously indexes all questions (and summary fallback) of a verified
     * experience into the AI service's pgvector store.
     */
    public void indexExperienceAsync(InterviewExperience experience) {
        if (experience == null) {
            return;
        }
        CompletableFuture.runAsync(() -> indexExperience(experience));
    }

    public void indexExperience(InterviewExperience experience) {
        List<QuestionItem> questions = experience.getQuestions();
        if (questions != null && !questions.isEmpty()) {
            for (QuestionItem q : questions) {
                long rawId = q.getId() != null ? q.getId() : (experience.getId() != null ? experience.getId() : 0L);
                long qId = 10_000_000L + rawId;
                String content = buildQuestionContent(experience, q);
                sendEmbedRequest(
                        qId,
                        experience.getId(),
                        experience.getCompany(),
                        experience.getRole(),
                        q.getCategory(),
                        q.getTopics(),
                        content
                );
            }
            return;
        }

        if (experience.getOverallSummary() != null && !experience.getOverallSummary().isBlank()) {
            long expId = 10_000_000L + (experience.getId() != null ? experience.getId() : 0L);
            sendEmbedRequest(
                    expId,
                    experience.getId(),
                    experience.getCompany(),
                    experience.getRole(),
                    experience.getInterviewType(),
                    experience.getInterviewType(),
                    experience.getOverallSummary()
            );
        }
    }

    private String buildQuestionContent(InterviewExperience exp, QuestionItem q) {
        StringBuilder sb = new StringBuilder();
        if (q.getRoundName() != null && !q.getRoundName().isBlank()) {
            sb.append(q.getRoundName()).append(": ");
        }
        if (q.getQuestionText() != null) {
            sb.append(q.getQuestionText());
        }
        if (q.getTopics() != null && !q.getTopics().isBlank()) {
            sb.append(" [Topics: ").append(q.getTopics()).append("]");
        }
        if (exp.getOverallSummary() != null && !exp.getOverallSummary().isBlank()) {
            sb.append(" | Summary: ").append(exp.getOverallSummary());
        }
        return sb.toString();
    }

    private void sendEmbedRequest(
            long questionId,
            Long experienceId,
            String company,
            String role,
            String category,
            String topics,
            String content
    ) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("question_id", questionId);
        payload.put("experience_id", experienceId);
        payload.put("company", company != null ? company : "Unknown");
        payload.put("role", role != null ? role : "Software Engineer");
        payload.put("category", category);
        payload.put("topics", topics);
        payload.put("content", content);

        try {
            restClient.post()
                    .uri("/embed")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .toBodilessEntity();
            log.info("Indexed verified question {} ({} - {}) into ai-service", questionId, company, role);
        } catch (Exception ex) {
            log.warn("Failed to index question {} into ai-service: {}", questionId, ex.getMessage());
        }
    }
}
