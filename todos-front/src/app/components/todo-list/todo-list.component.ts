import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TodoService } from '../../services/todo.service';
import { Todo, Page } from '../../models/todo.model';
import { TodoFormComponent } from '../todo-form/todo-form.component';

@Component({
  selector: 'app-todo-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TodoFormComponent],
  templateUrl: './todo-list.component.html',
  styleUrl: './todo-list.component.scss'
})
export class TodoListComponent implements OnInit {
  todos: Todo[] = [];
  currentPage = 0;
  pageSize = 20;
  totalElements = 0;
  totalPages = 0;
  showForm = false;
  editingTodo: Todo | null = null;
  loading = false;

  constructor(private todoService: TodoService) {}

  ngOnInit(): void {
    this.loadTodos();
  }

  loadTodos(): void {
    this.loading = true;
    this.todoService.findAll(this.currentPage, this.pageSize).subscribe({
      next: (page: Page<Todo>) => {
        this.todos = page.content;
        this.totalElements = page.totalElements;
        this.totalPages = page.totalPages;
        this.loading = false;
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadTodos();
  }

  openCreateForm(): void {
    this.editingTodo = null;
    this.showForm = true;
  }

  openEditForm(todo: Todo): void {
    this.editingTodo = todo;
    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingTodo = null;
  }

  onSaved(): void {
    this.closeForm();
    this.loadTodos();
  }

  deleteTodo(id: number): void {
    if (confirm('Supprimer ce TODO ?')) {
      this.todoService.delete(id).subscribe(() => this.loadTodos());
    }
  }

  toggleComplete(todo: Todo): void {
    this.todoService.update(todo.id, {
      title: todo.title,
      description: todo.description,
      completed: !todo.completed
    }).subscribe(() => this.loadTodos());
  }

  get pages(): number[] {
    const pages: number[] = [];
    const start = Math.max(0, this.currentPage - 2);
    const end = Math.min(this.totalPages - 1, this.currentPage + 2);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  }
}
