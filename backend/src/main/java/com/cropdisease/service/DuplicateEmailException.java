package com.cropdisease.service;

/**
 * The email is already registered. This is a normal result, not a server
 * fault, so AuthServlet answers it with HTTP 409.
 *
 * The check in AuthService can race with a second request. The database
 * unique key is the real guard, and this exception reports its rejection.
 */
public class DuplicateEmailException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public DuplicateEmailException(String message) {
        super(message);
    }
}
