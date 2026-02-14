package com.todos.controller;

import com.todos.dto.TodoRequest;
import com.todos.dto.TodoResponse;
import com.todos.service.TodoService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/todos")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
@Tag(name = "TODO API", description = "API de gestion des TODOs")
public class TodoController {

    private final TodoService todoService;

    @GetMapping
    @Operation(summary = "Lister tous les TODOs avec pagination",
               description = "Retourne une page de TODOs. Par défaut 20 éléments par page.")
    public ResponseEntity<Page<TodoResponse>> findAll(
            @Parameter(description = "Numéro de page (commence à 0)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Nombre d'éléments par page") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Tri (ex: createdAt,desc)") @RequestParam(defaultValue = "createdAt,desc") String sort) {

        String[] sortParams = sort.split(",");
        Sort.Direction direction = sortParams.length > 1 && sortParams[1].equalsIgnoreCase("asc")
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortParams[0]));

        return ResponseEntity.ok(todoService.findAll(pageable));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Récupérer un TODO par son ID")
    @ApiResponse(responseCode = "200", description = "TODO trouvé")
    @ApiResponse(responseCode = "404", description = "TODO non trouvé")
    public ResponseEntity<TodoResponse> findById(@PathVariable Long id) {
        return ResponseEntity.ok(todoService.findById(id));
    }

    @PostMapping
    @Operation(summary = "Créer un nouveau TODO")
    @ApiResponse(responseCode = "201", description = "TODO créé avec succès")
    public ResponseEntity<TodoResponse> create(@Valid @RequestBody TodoRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(todoService.create(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un TODO existant")
    @ApiResponse(responseCode = "200", description = "TODO modifié avec succès")
    @ApiResponse(responseCode = "404", description = "TODO non trouvé")
    public ResponseEntity<TodoResponse> update(@PathVariable Long id, @Valid @RequestBody TodoRequest request) {
        return ResponseEntity.ok(todoService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Supprimer un TODO")
    @ApiResponse(responseCode = "204", description = "TODO supprimé avec succès")
    @ApiResponse(responseCode = "404", description = "TODO non trouvé")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        todoService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
