import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

import { NotificationHost } from './shared/notification-host';

@Component({
  imports: [NotificationHost, RouterModule],
  selector: 'app-root',
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {}
