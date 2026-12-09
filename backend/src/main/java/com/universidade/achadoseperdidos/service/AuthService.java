package com.universidade.achadoseperdidos.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.universidade.achadoseperdidos.dto.LoginRequestDTO;
import com.universidade.achadoseperdidos.dto.LoginResponseDTO;
import com.universidade.achadoseperdidos.dto.RegisterRequestDTO;
import com.universidade.achadoseperdidos.model.Usuario;
import com.universidade.achadoseperdidos.model.enums.Perfil;
import com.universidade.achadoseperdidos.repository.UsuarioRepository;
import com.universidade.achadoseperdidos.security.jwt.JwtService;
import com.universidade.achadoseperdidos.service.exception.RecursoNaoEncontradoException;
import com.universidade.achadoseperdidos.service.exception.RegraNegocioException;

@Service
public class AuthService {

    private static final long TOKEN_EXPIRATION_SECONDS = 3600L;

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    public AuthService(AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       UsuarioRepository usuarioRepository,
                       PasswordEncoder passwordEncoder) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public LoginResponseDTO login(LoginRequestDTO request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        request.getEmail().trim(),
                        request.getSenha()
                )
        );

        Usuario usuario = usuarioRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado"));

        String token = jwtService.gerarToken(authentication);

        return new LoginResponseDTO(
                token,
                TOKEN_EXPIRATION_SECONDS,
                usuario.getEmail(),
                usuario.getRole()
        );
    }

    @Transactional
    public LoginResponseDTO registrar(RegisterRequestDTO request) {
        String emailNormalizado = request.getEmail().trim().toLowerCase();

        if (usuarioRepository.findByEmail(emailNormalizado).isPresent()) {
            throw new RegraNegocioException("E-mail já cadastrado");
        }

        Usuario novoUsuario = new Usuario(
                emailNormalizado,
                passwordEncoder.encode(request.getSenha()),
                Perfil.USUARIO
        );

        usuarioRepository.save(novoUsuario);

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        emailNormalizado,
                        request.getSenha()
                )
        );

        String token = jwtService.gerarToken(authentication);

        return new LoginResponseDTO(
                token,
                TOKEN_EXPIRATION_SECONDS,
                novoUsuario.getEmail(),
                novoUsuario.getRole()
        );
    }
}
