import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChildren,
} from '@angular/core';
import {
  ExperienceInspectorTab,
  ExperienceSignalPanelState,
} from './experience-viewer.types';

// Keep in sync with the tab breakpoint in the component styles.
const TABBED_LAYOUT_QUERY = '(max-width: 767px)';

@Component({
  selector: 'app-experience-signal-panel',
  templateUrl: './experience-signal-panel.component.html',
  styleUrls: ['./experience-signal-panel.component.sass'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class ExperienceSignalPanelComponent {
  readonly state = input.required<ExperienceSignalPanelState>();
  private readonly tabButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('tabButton');
  readonly tabs: ReadonlyArray<ExperienceInspectorTab> = [
    'overview',
    'search',
    'copilot',
  ];

  /** Wide viewports show every card at once, so only narrow ones are tabbed. */
  readonly tabbedLayout = signal(false);

  readonly tabChange = output<ExperienceInspectorTab>();
  readonly searchQueryChange = output<string>();
  readonly resultSelected = output<string>();
  readonly clearCacheRequested = output<void>();
  readonly warmUpRequested = output<void>();

  constructor() {
    if (typeof window === 'undefined') {
      return;
    }

    const query = window.matchMedia(TABBED_LAYOUT_QUERY);
    const syncLayout = () => this.tabbedLayout.set(query.matches);
    syncLayout();
    query.addEventListener('change', syncLayout);
    inject(DestroyRef).onDestroy(() =>
      query.removeEventListener('change', syncLayout),
    );
  }

  tabId(tab: ExperienceInspectorTab): string {
    return `experience-tab-${tab}`;
  }

  panelId(tab: ExperienceInspectorTab): string {
    return `experience-tabpanel-${tab}`;
  }

  onTabKeydown(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    const lastIndex = this.tabs.length - 1;
    let nextIndex: number;
    switch (event.key) {
      case 'ArrowRight':
        nextIndex = index === lastIndex ? 0 : index + 1;
        break;
      case 'ArrowLeft':
        nextIndex = index === 0 ? lastIndex : index - 1;
        break;
      case 'Home':
        nextIndex = 0;
        break;
      case 'End':
        nextIndex = lastIndex;
        break;
      default:
        return;
    }

    event.preventDefault();
    this.tabButtons()[nextIndex].nativeElement.focus();
    this.tabChange.emit(this.tabs[nextIndex]);
  }
}
