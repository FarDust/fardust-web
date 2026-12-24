import { Component } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.sass'],
  standalone: false,
})
export class AppComponent {
  title = 'landing-fardust';

  constructor(private translate: TranslateService) {
    translate.setDefaultLang('en');
    const browserLang = translate.getBrowserLang();
    translate.use(browserLang && browserLang.startsWith('es') ? 'es' : 'en');
  }

  // With <base href="/">, following "#main-content" would load the home page from any other route.
  skipToContent(event: Event, main: HTMLElement): void {
    event.preventDefault();
    main.focus({ preventScroll: true });
    main.scrollIntoView();
  }
}
