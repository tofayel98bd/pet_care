package com.petscare.security;

import com.petscare.entity.Employee;
import com.petscare.repository.EmployeeRepository;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Collection;
import java.util.Optional;

@Component
public class AuthSuccessHandler implements AuthenticationSuccessHandler {

    @Autowired
    private EmployeeRepository employeeRepository;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
            Authentication authentication) throws IOException, ServletException {
        String username = authentication.getName();
        Collection<? extends GrantedAuthority> authorities = authentication.getAuthorities();
        String role = authorities.isEmpty() ? "" : authorities.iterator().next().getAuthority();
        String redirectUrl = "/index.html";

        // Set common cookies
        response.addCookie(new Cookie("user", username));

        if (role.equals("ROLE_ADMIN")) {
            redirectUrl = "/admin.html";
            response.addCookie(new Cookie("type", "admin"));
        } else if (role.equals("ROLE_DOCTOR")) {
            redirectUrl = "/doctor.html";
            response.addCookie(new Cookie("type", "doctor"));

            Optional<Employee> doc = employeeRepository.findByUsername(username);
            if (doc.isPresent()) {
                response.addCookie(new Cookie("role", doc.get().getRole()));
                response.addCookie(new Cookie("specialty", doc.get().getSpecialty()));
                response.addCookie(new Cookie("doctorId", String.valueOf(doc.get().getId())));

                if ("Rescue".equalsIgnoreCase(doc.get().getRole())) {
                    redirectUrl = "/rescue.html";
                }
            }
        } else if (role.equals("ROLE_RESCUE")) {
            redirectUrl = "/rescue.html";
            response.addCookie(new Cookie("type", "rescue"));
        } else {
            redirectUrl = "/client.html";
            response.addCookie(new Cookie("type", "customer"));
        }

        response.setContentType("application/json");
        response.getWriter().write("{\"success\":true, \"redirect\":\"" + redirectUrl + "\"}");
    }
}
