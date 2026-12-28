package com.placementiq.controller;

import com.placementiq.model.User;
import com.placementiq.repository.UserRepository;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;

import java.util.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Value("${google.client.id:}")
    private String googleClientId;

    @Value("${placementiq.admin.email:admin@placementiq.com}")
    private String adminEmail;

    @Value("${placementiq.admin.password:admin123}")
    private String adminPassword;

    private final RestClient googleRestClient = RestClient.create();

    // Temporary storage for OTP simulation
    private final Map<String, String> otpStore = new HashMap<>();

    @PostConstruct
    public void ensureDefaultAdmin() {
        if (userRepository.findByRoleOrderByCreatedAtDesc("SUPER_ADMIN").isEmpty()) {
            User admin = new User();
            admin.setName("PlacementIQ Platform Admin");
            admin.setEmail(adminEmail);
            admin.setPassword(passwordEncoder.encode(adminPassword));
            admin.setRole("SUPER_ADMIN");
            admin.setApprovalStatus("ACTIVE");
            admin.setCollege("PlacementIQ Central Administration");
            admin.setBranch("Institutional Network Ops");
            admin.setTargetRole("Master Platform Administrator");
            admin.setBadge("Platform Super Admin");
            admin.setProvider("local");
            admin.setAvatar("https://api.dicebear.com/7.x/shapes/svg?seed=" + adminEmail);
            userRepository.save(admin);
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> credentials) {
        String email = credentials.get("email");
        String password = credentials.get("password");

        if (email == null || email.isBlank() || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and password are required"));
        }

        Optional<User> optionalUser = userRepository.findByEmailIgnoreCase(email.trim());
        if (optionalUser.isEmpty()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "No account found with that email. Please sign up first."));
        }

        User user = optionalUser.get();
        boolean passwordMatches = user.getPassword() != null && (
                passwordEncoder.matches(password, user.getPassword())
                        || password.equals(user.getPassword())
        );
        if (!passwordMatches) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Invalid email or password."));
        }

        if ("COLLEGE_TPO".equalsIgnoreCase(user.getRole()) && !"ACTIVE".equalsIgnoreCase(user.getApprovalStatus())) {
            String status = user.getApprovalStatus() != null ? user.getApprovalStatus() : "PENDING_APPROVAL";
            String msg = "PENDING_APPROVAL".equalsIgnoreCase(status)
                    ? "Your college TPO account is awaiting Super Admin verification."
                    : "Your college TPO account is currently " + status.toLowerCase().replace('_', ' ') + ". Contact the platform admin.";
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", msg, "approvalStatus", status));
        }

        if ("SUSPENDED".equalsIgnoreCase(user.getApprovalStatus()) || "REJECTED".equalsIgnoreCase(user.getApprovalStatus())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Account access is " + user.getApprovalStatus().toLowerCase() + "."));
        }

        String token = "piq_jwt_" + Base64.getEncoder().encodeToString((user.getId() + ":" + System.currentTimeMillis()).getBytes());

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", user);
        response.put("message", "Login successful");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/google")
    public ResponseEntity<?> googleLogin(@RequestBody Map<String, Object> request) {
        String idToken = request.get("idToken") instanceof String s ? s : null;
        String accessToken = request.get("accessToken") instanceof String s ? s : null;
        @SuppressWarnings("unchecked")
        Map<String, Object> profile = (Map<String, Object>) request.get("profile");

        String email = null;
        String name = null;
        String avatar = null;

        boolean isSimulatedDevToken = (googleClientId == null || googleClientId.isBlank())
                && idToken != null && idToken.endsWith(".simulatedSignature");

        if (accessToken != null && !accessToken.isBlank()) {
            try {
                Map<String, Object> userInfo = googleRestClient.get()
                        .uri("https://www.googleapis.com/oauth2/v3/userinfo")
                        .header("Authorization", "Bearer " + accessToken)
                        .retrieve()
                        .body(new ParameterizedTypeReference<>() {});
                if (userInfo == null || userInfo.get("email") == null) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("message", "Invalid Google access token"));
                }
                Object verifiedFlag = userInfo.get("email_verified");
                if (Boolean.FALSE.equals(verifiedFlag) || "false".equalsIgnoreCase(String.valueOf(verifiedFlag))) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("message", "Google email is not verified"));
                }
                email = String.valueOf(userInfo.get("email"));
                name = userInfo.get("name") != null ? String.valueOf(userInfo.get("name")) : email.split("@")[0];
                avatar = userInfo.get("picture") != null ? String.valueOf(userInfo.get("picture")) : null;
            } catch (Exception ex) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Google access token verification failed: " + ex.getMessage()));
            }
        } else if (idToken != null && !idToken.isBlank() && !isSimulatedDevToken) {
            try {
                Map<String, Object> tokenInfo = googleRestClient.get()
                        .uri("https://oauth2.googleapis.com/tokeninfo?id_token={token}", idToken)
                        .retrieve()
                        .body(new ParameterizedTypeReference<>() {});
                if (tokenInfo == null || tokenInfo.get("email") == null) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("message", "Invalid Google ID token"));
                }
                if (googleClientId != null && !googleClientId.isBlank()
                        && !googleClientId.equals(String.valueOf(tokenInfo.get("aud")))) {
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body(Map.of("message", "Google ID token audience mismatch"));
                }
                email = String.valueOf(tokenInfo.get("email"));
                name = tokenInfo.get("name") != null ? String.valueOf(tokenInfo.get("name")) : email.split("@")[0];
                avatar = tokenInfo.get("picture") != null ? String.valueOf(tokenInfo.get("picture")) : null;
            } catch (Exception ex) {
                return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                        .body(Map.of("message", "Google ID token verification failed: " + ex.getMessage()));
            }
        } else if (isSimulatedDevToken && profile != null && profile.get("email") != null) {
            email = String.valueOf(profile.get("email"));
            name = profile.get("name") != null ? String.valueOf(profile.get("name")) : email.split("@")[0];
            avatar = profile.get("avatar") != null ? String.valueOf(profile.get("avatar")) : null;
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Google accessToken or idToken is required"));
        }

        if (avatar == null || avatar.isBlank()) {
            avatar = "https://api.dicebear.com/7.x/bottts/svg?seed=" + email;
        }

        Optional<User> optionalUser = userRepository.findByEmailIgnoreCase(email);
        User user;
        if (optionalUser.isPresent()) {
            user = optionalUser.get();
            user.setAvatar(avatar);
            user.setProvider("google");
            user = userRepository.save(user);
        } else {
            user = new User();
            user.setName(name);
            user.setEmail(email);
            user.setAvatar(avatar);
            user.setCollege("CVR College of Engineering");
            user.setBranch("Computer Science & Engineering");
            user.setGraduationYear(2026);
            user.setTargetRole("SDE 1 / Full Stack");
            user.setPointsForCommunityVerification(0);
            user.setExperiencesPostedCount(0);
            user.setCorrectExperiencesPercentage(100.0);
            user.setProvider("google");
            user.setBadge("Google Verified");
            user = userRepository.save(user);
        }

        String token = "piq_jwt_google_" + Base64.getEncoder().encodeToString((user.getId() + ":" + System.currentTimeMillis()).getBytes());

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", user);
        response.put("message", "Google OAuth successful");
        return ResponseEntity.ok(response);
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody User userData) {
        if (userData.getEmail() == null || userData.getEmail().isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email is required"));
        }

        if (userRepository.existsByEmailIgnoreCase(userData.getEmail())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email already registered"));
        }

        if (userData.getPointsForCommunityVerification() == 0) {
            userData.setPointsForCommunityVerification(120); // Initial bonus
        }
        if (userData.getAvatar() == null || userData.getAvatar().isBlank()) {
            userData.setAvatar("https://api.dicebear.com/7.x/bottts/svg?seed=" + userData.getEmail());
        }
        if (userData.getPassword() != null && !userData.getPassword().isBlank()) {
            userData.setPassword(passwordEncoder.encode(userData.getPassword()));
        }
        if (userData.getRole() == null || userData.getRole().isBlank() || "SUPER_ADMIN".equalsIgnoreCase(userData.getRole())) {
            userData.setRole("STUDENT");
        }
        if ("COLLEGE_TPO".equalsIgnoreCase(userData.getRole())) {
            userData.setApprovalStatus("PENDING_APPROVAL");
            userData.setBadge("Campus TPO (Pending Verification)");
        } else {
            userData.setApprovalStatus("ACTIVE");
        }
        userData.setProvider("local");
        userData.setCorrectExperiencesPercentage(100.0);

        User saved = userRepository.save(userData);
        if ("PENDING_APPROVAL".equalsIgnoreCase(saved.getApprovalStatus())) {
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "user", saved,
                    "pendingApproval", true,
                    "message", "College TPO registration submitted. Awaiting Super Admin verification."
            ));
        }

        String token = "piq_jwt_" + Base64.getEncoder().encodeToString((saved.getId() + ":" + System.currentTimeMillis()).getBytes());

        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", saved);
        response.put("message", "Registration successful");
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/college-request")
    public ResponseEntity<?> requestCollegeTpo(@RequestBody Map<String, Object> body) {
        String email = body.get("email") instanceof String s ? s.trim() : null;
        String college = body.get("college") instanceof String s ? s.trim() : null;
        String coordinatorName = body.get("coordinatorName") instanceof String s ? s.trim() : null;
        String campusCode = body.get("campusCode") instanceof String s ? s.trim() : null;
        String password = body.get("password") instanceof String s ? s : "password123";
        Integer studentCount = body.get("studentCount") instanceof Number n ? n.intValue() : 1200;

        if (email == null || email.isBlank() || college == null || college.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("message", "College name and official email are required"));
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return ResponseEntity.badRequest().body(Map.of("message", "An account with this official email already exists"));
        }

        User tpo = new User();
        tpo.setName(coordinatorName != null && !coordinatorName.isBlank() ? coordinatorName : college + " Placement Cell");
        tpo.setEmail(email);
        tpo.setPassword(passwordEncoder.encode(password));
        tpo.setRole("COLLEGE_TPO");
        tpo.setApprovalStatus("PENDING_APPROVAL");
        tpo.setCollege(college);
        tpo.setCampusCode(campusCode != null && !campusCode.isBlank()
                ? campusCode
                : college.substring(0, Math.min(4, college.length())).toUpperCase() + "-TPO");
        tpo.setBranch("Training & Placement Office");
        tpo.setTargetRole("Campus Placement Coordinator");
        tpo.setStudentCount(studentCount);
        tpo.setBadge("Campus TPO (Pending Verification)");
        tpo.setProvider("local");
        tpo.setAvatar("https://api.dicebear.com/7.x/identicon/svg?seed=" + email);

        User saved = userRepository.save(tpo);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "tpo", saved,
                "message", "College verification request submitted for Super Admin review"
        ));
    }

    @PostMapping("/send-signup-otp")
    public ResponseEntity<?> sendSignupOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otp = "849201";
        otpStore.put("signup_" + email, otp);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "OTP sent successfully to " + email,
                "otpPreview", otp
        ));
    }

    @PostMapping("/send-forgot-password-otp")
    public ResponseEntity<?> sendForgotPasswordOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otp = "592831";
        otpStore.put("reset_" + email, otp);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Password reset OTP sent to " + email,
                "otpPreview", otp
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String newPassword = request.get("newPassword");
        Optional<User> optionalUser = userRepository.findByEmailIgnoreCase(email);
        if (optionalUser.isPresent()) {
            User user = optionalUser.get();
            user.setPassword(newPassword);
            userRepository.save(user);
        }
        return ResponseEntity.ok(Map.of(
                "success", true,
                "message", "Password has been successfully updated"
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<?> getCurrentUser(@RequestHeader(value = "Authorization", required = false) String authHeader) {
        List<User> all = userRepository.findAll();
        if (all.isEmpty()) {
            // Seed default primary user
            User seed = new User();
            seed.setName("Rithwik Sharma");
            seed.setEmail("rithwik@cvr.ac.in");
            seed.setPassword("password123");
            seed.setCollege("CVR College of Engineering");
            seed.setBranch("Computer Science & Engineering");
            seed.setGraduationYear(2026);
            seed.setTargetRole("SDE 1 / Backend Engineer");
            seed.setAvatar("https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80");
            seed.setBio("Campus placement candidate targeting SDE 1 in Tier-1 product tech. Verified 40+ peer interview logs.");
            seed.setPointsForCommunityVerification(285);
            seed.setExperiencesPostedCount(3);
            seed.setCorrectExperiencesPercentage(94.5);
            seed.setVerifiedReviewsCount(38);
            seed.setBadge("Senior Peer Sentinel");
            seed = userRepository.save(seed);
            return ResponseEntity.ok(seed);
        }
        return ResponseEntity.ok(all.get(0));
    }

    @PutMapping("/profile")
    public ResponseEntity<?> updateProfile(@RequestBody Map<String, Object> updates) {
        List<User> all = userRepository.findAll();
        if (!all.isEmpty()) {
            User user = all.get(0);
            if (updates.containsKey("name")) user.setName((String) updates.get("name"));
            if (updates.containsKey("college")) user.setCollege((String) updates.get("college"));
            if (updates.containsKey("targetRole")) user.setTargetRole((String) updates.get("targetRole"));
            if (updates.containsKey("bio")) user.setBio((String) updates.get("bio"));
            user = userRepository.save(user);
            return ResponseEntity.ok(user);
        }
        return ResponseEntity.notFound().build();
    }
}
