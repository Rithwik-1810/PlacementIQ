package com.placementiq.model;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Entity
@Table(name = "question_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class QuestionItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String roundName;
    private String category;
    private String difficulty;

    @Column(columnDefinition = "TEXT")
    private String questionText;

    private String topics;
}
