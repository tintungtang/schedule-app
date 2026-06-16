import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-layout',
  templateUrl: './app-layout.html',
  styleUrl: './app-layout.scss',
})
export class AppLayout {
  readonly navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Schedules', path: '/schedules' },
    { label: 'Settings', path: '/settings' },
  ];
}
