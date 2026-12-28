package com.placementiq.model;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    private String password;

    private String college;
    private String campusCode;
    private String branch;
    private Integer graduationYear;
    private String targetRole;
    private Integer studentCount = 0;

    @Column(nullable = false)
    private String role = "STUDENT"; // "STUDENT", "COLLEGE_TPO", "SUPER_ADMIN"

    @Column(nullable = false)
    private String approvalStatus = "ACTIVE"; // "ACTIVE", "PENDING_APPROVAL", "REJECTED", "SUSPENDED"

    @Column(columnDefinition = "TEXT")
    private String avatar;

    @Column(columnDefinition = "TEXT")
    private String bio;

    // The 3 required metrics
    private int pointsForCommunityVerification = 100;
    private int experiencesPostedCount = 0;
    private double correctExperiencesPercentage = 100.0;

    private int verifiedReviewsCount = 0;
    private String provider = "local"; // "local" or "google"
    private String badge = "Verified Contributor";

    private LocalDateTime createdAt = LocalDateTime.now();
}
