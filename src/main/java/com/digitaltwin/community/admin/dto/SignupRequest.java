package com.digitaltwin.community.admin.dto;

import javax.validation.constraints.NotBlank;
import javax.validation.constraints.Pattern;
import javax.validation.constraints.Size;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class SignupRequest {
	
	@NotBlank(message = "아이디를 입력해주세요.")
	@Size(min =3,max=12,message="아이디는 3~12자로 입력해주세요.")
	@Pattern(regexp="^[a-zA-Z0.9._-]+$",message="아이디는 영문,숫자,점,밑줄,하이픈만 사용할 수 있습니다.")
	private String username;
	
	@NotBlank(message="비밀번호를 입력해주세요.")
	@Size(min=4,max=12,message="비밀번호는 4~12로 입력해주세요.")
	private String password;
	
	@NotBlank(message = "비밀번호 확인을 입력해주세요.")
	private String passwordConfirm;
	
	@NotBlank(message="초대 코드를 입력해주세요.")
	private String signupKey;
}
