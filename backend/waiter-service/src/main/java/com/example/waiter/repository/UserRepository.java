package com.example.waiter.repository;

import com.example.waiter.model.DataModels;
import com.example.waiter.model.DataModels.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepository extends JpaRepository<User, String> {
}
