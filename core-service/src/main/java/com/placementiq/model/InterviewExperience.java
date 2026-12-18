package com.placementiq.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "interview_experiences")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class InterviewExperience {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String company;
    private String role;
    private String interviewType;
    private String date;
    private String studentBranch;
    private Double ctcLpa;
    
    private String authorId;
    private String authorName;
    private String authorEmail;
    
    private int upvotes = 0;
    private int downvotes = 0;
    private boolean verified = false;
    private String status = "PENDING";

    @Column(columnDefinition = "TEXT")
    private String overallSummary;

    @OneToMany(cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    @JoinColumn(name = "experience_id")
    private List<QuestionItem> questions = new ArrayList<>();

    private LocalDateTime createdAt = LocalDateTime.now();
}
