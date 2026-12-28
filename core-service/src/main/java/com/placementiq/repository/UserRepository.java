package com.placementiq.repository;

import com.placementiq.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    Optional<User> findByEmailIgnoreCase(String email);
    Boolean existsByEmailIgnoreCase(String email);
    List<User> findByRoleOrderByCreatedAtDesc(String role);
    List<User> findByRoleAndApprovalStatus(String role, String approvalStatus);
    List<User> findAllByOrderByPointsForCommunityVerificationDesc();
}
