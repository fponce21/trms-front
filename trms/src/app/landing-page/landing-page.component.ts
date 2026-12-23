import { Component, signal } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatTabsModule } from '@angular/material/tabs';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

@Component({
  selector: 'app-landing-page',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatTabsModule,
    MatInputModule,
    MatButtonModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: './landing-page.component.html',
  styleUrl: './landing-page.component.css'
})

export class LandingPageComponent {
  isLoginMode = signal(true);
  loginData = { username: '', password: '' };
  registerData = { username: '', password: '', email: '' };
  errorMessage = signal('');
  isLoading = signal(false);

  constructor(private authService: AuthService, private router: Router) {}

  // Set the mode from the tab that is now selected instead of flipping it.
  // The tab group also fires this event when the code changes the tab (after a
  // successful register), so flipping would undo that change and clear the message.
  onTabChange(index: number) {
    const isLogin = index === 0;
    if (isLogin !== this.isLoginMode()) {
      this.isLoginMode.set(isLogin);
      this.errorMessage.set('');
    }
  }

  onSubmit() {
    this.isLoading.set(true);
    this.errorMessage.set('');

    if (this.isLoginMode()) {
      this.authService.login(this.loginData.username, this.loginData.password).subscribe({
        next: () => {
          this.isLoading.set(false);
          localStorage.setItem('username', this.loginData.username);
          this.router.navigate(['/dashboard']);
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('Invalid username or password');
        },
      });
    } else {
      this.authService.register(this.registerData).subscribe({
        next: () => {
          this.isLoading.set(false);
          this.isLoginMode.set(true);
          this.errorMessage.set('Registration successful! Please log in.');
        },
        error: () => {
          this.isLoading.set(false);
          this.errorMessage.set('Registration failed. Username or email may exist.');
        },
      });
    }
  }

}
