package com.digitaltwin.community.admin.dto;

import lombok.Getter;

@Getter
public class SignupResponse {
	private final boolean registered;
	private final String message;
	private final String username;
	
	public SignupResponse(boolean registered,String message,String username) {
		this.registered=registered;
		this.message=message;
		this.username=username;
	}
}
