import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { User, UserRole } from '../../models/user.model';

@Component({
  selector: 'app-user-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './user-form.html',
  styleUrls: ['./user-form.scss']
})
export class UserFormComponent implements OnInit {
  @Input() onUserAdded: (user: Omit<User, 'id' | 'createdAt'>) => void = () => {};
  @Input() onClose: () => void = () => {};

  form!: FormGroup;
  isSubmitting = false;
  roles: UserRole[] = ['Admin', 'Editor', 'Viewer'];

  constructor(private fb: FormBuilder) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(50)]],
      email: ['', [Validators.required, Validators.email]],
      role: ['', Validators.required]
    });
  }

  get nameControl() { return this.form.get('name')!; }
  get emailControl() { return this.form.get('email')!; }
  get roleControl() { return this.form.get('role')!; }

  getError(field: string): string | null {
    const ctrl = this.form.get(field);
    if (!ctrl || !ctrl.touched || !ctrl.errors) return null;
    if (ctrl.errors['required']) return `${this.capitalize(field)} is required`;
    if (ctrl.errors['email']) return 'Enter a valid email address';
    if (ctrl.errors['minlength']) return `${this.capitalize(field)} must be at least 2 characters`;
    if (ctrl.errors['maxlength']) return `${this.capitalize(field)} is too long`;
    return null;
  }

  private capitalize(s: string): string {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  onSubmit(): void {
    if (this.isSubmitting) return;

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.isSubmitting = true;
    // Simulate async (e.g., API call)
    setTimeout(() => {
      try {
        this.onUserAdded(this.form.value as Omit<User, 'id' | 'createdAt'>);
      } catch (err) {
        console.error('Failed to submit user form', err);
      } finally {
        this.isSubmitting = false;
      }
    }, 500);
  }
}
