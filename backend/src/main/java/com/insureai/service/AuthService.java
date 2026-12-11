package com.insureai.service;

import com.insureai.dto.request.LoginRequest;
import com.insureai.dto.response.LoginResponse;
import com.insureai.dto.response.UserProfileResponse;

public interface AuthService {

    LoginResponse login(LoginRequest request);

    UserProfileResponse getCurrentUserProfile();
}
