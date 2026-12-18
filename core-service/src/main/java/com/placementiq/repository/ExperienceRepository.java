package com.placementiq.repository;

import com.placementiq.model.InterviewExperience;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExperienceRepository extends JpaRepository<InterviewExperience, Long> {
    List<InterviewExperience> findByCompanyIgnoreCase(String company);
    List<InterviewExperience> findByVerified(boolean verified);
    List<InterviewExperience> findByRoleContainingIgnoreCase(String role);
}
