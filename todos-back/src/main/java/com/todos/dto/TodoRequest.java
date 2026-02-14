package com.todos.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.*;

@Getter @Setter
@NoArgsConstructor @AllArgsConstructor
@Builder
@Schema(description = "Requête de création/modification d'un TODO")
public class TodoRequest {

    @NotBlank(message = "Le titre est obligatoire")
    @Size(max = 255, message = "Le titre ne peut pas dépasser 255 caractères")
    @Schema(description = "Titre du TODO", example = "Acheter du lait")
    private String title;

    @Size(max = 1000, message = "La description ne peut pas dépasser 1000 caractères")
    @Schema(description = "Description détaillée", example = "Aller au supermarché acheter 2L de lait")
    private String description;

    @Schema(description = "Statut de complétion", example = "false")
    private boolean completed;
}
