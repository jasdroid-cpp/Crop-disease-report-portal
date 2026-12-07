
package com.cropdisease.model;

public class User {

    private Long userId;
    private String fullName;
    private String email;
    private String mobileNumber;
    private String passwordHash;
    private String role;
    private String expertStatus;

    // Default constructor
    public User() {
    }

    // Parameterized constructor
    public User(
            Long userId,
            String fullName,
            String email,
            String mobileNumber,
            String passwordHash,
            String role,
            String expertStatus
    ) {
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.mobileNumber = mobileNumber;
        this.passwordHash = passwordHash;
        this.role = role;
        this.expertStatus = expertStatus;
    }

    // Getters and Setters

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getMobileNumber() {
        return mobileNumber;
    }

    public void setMobileNumber(String mobileNumber) {
        this.mobileNumber = mobileNumber;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getExpertStatus() {
        return expertStatus;
    }

    public void setExpertStatus(String expertStatus) {
        this.expertStatus = expertStatus;
    }
}
