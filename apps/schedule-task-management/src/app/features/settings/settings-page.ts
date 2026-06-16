import { Component, signal } from '@angular/core';

@Component({
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
})
export class SettingsPage {
  protected readonly apiBaseUrl = signal('/api');
  protected readonly refreshIntervalSeconds = signal(60);
}
