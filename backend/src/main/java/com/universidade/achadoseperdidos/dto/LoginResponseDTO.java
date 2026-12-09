package com.universidade.achadoseperdidos.dto;

import com.universidade.achadoseperdidos.model.enums.Perfil;

public class LoginResponseDTO {

    private String token;
    private long expiresIn;
    private String email;
    private Perfil role;

    public LoginResponseDTO() {
    }

    public LoginResponseDTO(String token, long expiresIn) {
        this.token = token;
        this.expiresIn = expiresIn;
    }

    public LoginResponseDTO(String token, long expiresIn, String email, Perfil role) {
        this.token = token;
        this.expiresIn = expiresIn;
        this.email = email;
        this.role = role;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public long getExpiresIn() {
        return expiresIn;
    }

    public void setExpiresIn(long expiresIn) {
        this.expiresIn = expiresIn;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Perfil getRole() {
        return role;
    }

    public void setRole(Perfil role) {
        this.role = role;
    }
}
