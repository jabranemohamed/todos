import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TodoService } from '../../services/todo.service';
import { Todo, TodoRequest } from '../../models/todo.model';

@Component({
  selector: 'app-todo-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './todo-form.component.html',
  styleUrl: './todo-form.component.scss'
})
export class TodoFormComponent implements OnInit {
  @Input() todo: Todo | null = null;
  @Output() saved = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  form: TodoRequest = { title: '', description: '', completed: false };
  submitting = false;

  constructor(private todoService: TodoService) {}

  ngOnInit(): void {
    if (this.todo) {
      this.form = {
        title: this.todo.title,
        description: this.todo.description,
        completed: this.todo.completed
      };
    }
  }

  onSubmit(): void {
    if (!this.form.title.trim()) return;
    this.submitting = true;

    const obs = this.todo
      ? this.todoService.update(this.todo.id, this.form)
      : this.todoService.create(this.form);

    obs.subscribe({
      next: () => {
        this.submitting = false;
        this.saved.emit();
      },
      error: () => {
        this.submitting = false;
      }
    });
  }

  onCancel(): void {
    this.cancelled.emit();
  }
}
