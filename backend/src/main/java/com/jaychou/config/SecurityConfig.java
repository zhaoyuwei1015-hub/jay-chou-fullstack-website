package com.jaychou.config;

import com.jaychou.security.JwtAuthenticationFilter;
import com.jaychou.security.RestAccessDeniedHandler;
import com.jaychou.security.RestAuthenticationEntryPoint;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {

        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler,
            CorsProperties corsProperties) throws Exception {

        http

                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())

                .sessionManagement(session -> session
                        .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)

                .authorizeHttpRequests(auth -> auth

                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                        .requestMatchers("/api/auth/register", "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/actuator/health").permitAll()

                        .requestMatchers(HttpMethod.GET,
                                "/api/songs", "/api/songs/**",
                                "/api/albums", "/api/albums/**",
                                "/api/movies", "/api/movies/**",
                                "/api/books", "/api/books/**",
                                "/api/awards", "/api/awards/**",
                                "/api/external-works", "/api/external-works/**")
                        .permitAll()

                        .requestMatchers(HttpMethod.POST, "/api/ai/chat").permitAll()

                        .requestMatchers(HttpMethod.POST,
                                "/api/songs", "/api/songs/**",
                                "/api/albums", "/api/albums/**",
                                "/api/movies", "/api/movies/**",
                                "/api/books", "/api/books/**",
                                "/api/awards", "/api/awards/**",
                                "/api/external-works", "/api/external-works/**")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.PUT,
                                "/api/songs", "/api/songs/**",
                                "/api/albums", "/api/albums/**",
                                "/api/movies", "/api/movies/**",
                                "/api/books", "/api/books/**",
                                "/api/awards", "/api/awards/**",
                                "/api/external-works", "/api/external-works/**")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.DELETE,
                                "/api/songs", "/api/songs/**",
                                "/api/albums", "/api/albums/**",
                                "/api/movies", "/api/movies/**",
                                "/api/books", "/api/books/**",
                                "/api/awards", "/api/awards/**",
                                "/api/external-works", "/api/external-works/**")
                        .hasRole("ADMIN")

                        .requestMatchers("/api/auth/me").authenticated()

                        .anyRequest().authenticated()
                )

                .exceptionHandling(exceptions -> exceptions
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))

                .addFilterBefore(jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(CorsProperties corsProperties) {
        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(corsProperties.getAllowedOrigins());
        configuration.setAllowedMethods(List.of(
                "GET", "POST", "PUT", "DELETE", "OPTIONS"
        ));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setExposedHeaders(List.of("Authorization"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
