package com.digitaltwin.community.admin.entity;

import javax.persistence.*;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.AccessLevel;

@Entity
@Getter
@Table(name = "admin_user")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AdminUser {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 50)
	private String username;

	@Column(nullable = false)
	private String password;

	@Column(nullable = false, length = 20)
	private String role;

	@Column(nullable = false)
	private boolean enabled;

	public AdminUser(String username, String password) {
		this(username, password, "ROLE_ADMIN");
	}

	public AdminUser(String username, String password, String role) {
		this.username = username;
		this.password = password;
		this.role = role;
		this.enabled = true;
	}
}