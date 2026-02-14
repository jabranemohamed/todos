package com.todos.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.*;
import java.time.LocalDateTime;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
@Schema(description = "Réponse contenant un TODO")
public class TodoResponse {

    @Schema(description = "Identifiant unique", example = "1")
    private Long id;

    @Schema(description = "Titre du TODO", example = "Acheter du lait")
    private String title;

    @Schema(description = "Description détaillée", example = "Aller au supermarché")
    private String description;

    @Schema(description = "Statut de complétion", example = "false")
    private boolean completed;

    @Schema(description = "Date de création")
    private LocalDateTime createdAt;

    @Schema(description = "Date de dernière modification")
    private LocalDateTime updatedAt;
}
