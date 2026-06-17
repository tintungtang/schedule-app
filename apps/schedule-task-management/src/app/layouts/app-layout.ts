import { Component, signal } from '@angular/core';

import { HeaderComponent } from './header/header';
import { PageContainerComponent } from './page-container/page-container';
import { SidebarComponent } from './sidebar/sidebar';

export interface NavigationItem {
  label: string;
  path: string;
}

@Component({
  imports: [HeaderComponent, PageContainerComponent, SidebarComponent],
  selector: 'app-layout',
  templateUrl: './app-layout.html',
  styleUrl: './app-layout.scss',
})
export class AppLayoutComponent {
  readonly navItems = [
    { label: 'Dashboard', path: '/dashboard' },
    { label: 'Schedule Tasks', path: '/schedules' },
    { label: 'Task Executions', path: '/task-executions' },
    { label: 'Monitoring', path: '/monitoring' },
    { label: 'Settings', path: '/settings' },
  ] satisfies NavigationItem[];

  readonly isMobileMenuOpen = signal(false);

  closeMobileMenu() {
    this.isMobileMenuOpen.set(false);
  }

  toggleMobileMenu() {
    this.isMobileMenuOpen.update((isOpen) => !isOpen);
  }
}
