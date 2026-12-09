package com.universidade.achadoseperdidos.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;

import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "Sistema de Achados e Perdidos API",
                version = "2.0.0",
                description = "API RESTful do Sistema de Achados e Perdidos Universitário com autenticação JWT (Bearer), autorização por papéis (ADMIN e USUARIO), filtros dinâmicos combináveis e PostgreSQL."
        ),
        security = @SecurityRequirement(name = "bearerAuth")
)
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT",
        description = "Informe o token JWT obtido em POST /auth/login ou POST /auth/register"
)
public class OpenApiConfig {
}
