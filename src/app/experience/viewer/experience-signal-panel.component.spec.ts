import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { PretextTextComponent } from '../../pretext/pretext-text.component';
import { ExperienceSignalPanelComponent } from './experience-signal-panel.component';
import { ExperienceSignalPanelState } from './experience-viewer.types';

describe('ExperienceSignalPanelComponent', () => {
  let fixture: ComponentFixture<ExperienceSignalPanelComponent>;
  let component: ExperienceSignalPanelComponent;

  const state: ExperienceSignalPanelState = {
    overviewFields: [{ label: 'Role', value: 'Software Engineer' }],
    documentFields: [{ label: 'Artifact', value: 'Curriculum Vitae' }],
    sessionFields: [{ label: 'Route', value: '/experience' }],
    searchQuery: 'Angular',
    searchResults: [],
    activeTab: 'search',
    aiReadiness: 'idle',
    aiStatusCopy: 'Automation session parked local model warmup.',
    hoverTargetCount: 8,
    cacheCount: 0,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ExperienceSignalPanelComponent],
      imports: [PretextTextComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ExperienceSignalPanelComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('state', state);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should give the panel search field stable id and name attributes', () => {
    const searchInput = fixture.debugElement.query(
      By.css('#experience-panel-search'),
    ).nativeElement as HTMLInputElement;

    expect(searchInput.name).toBe('experience-panel-search');
    expect(searchInput.value).toBe('Angular');
  });

  const tabs = () =>
    Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('[role="tab"]'),
    );

  it('should link every tab to its panel and expose the selected one', () => {
    component.tabbedLayout.set(true);
    fixture.detectChanges();

    expect(tabs().map((tab) => tab.getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(tabs().map((tab) => tab.tabIndex)).toEqual([-1, 0, -1]);
    for (const tab of tabs()) {
      const panel = fixture.nativeElement.querySelector(
        `#${tab.getAttribute('aria-controls')}`,
      ) as HTMLElement;
      expect(panel.getAttribute('role')).toBe('tabpanel');
      expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    }
  });

  it('should not expose tab panels when every card is visible', () => {
    component.tabbedLayout.set(false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="tabpanel"]')).toBeNull();
  });

  it('should move focus and selection with the keyboard', () => {
    // The tab list is only displayed, and so focusable, on narrow viewports.
    const tabList = fixture.nativeElement.querySelector(
      '[role="tablist"]',
    ) as HTMLElement;
    tabList.style.display = 'flex';
    const selected: string[] = [];
    component.tabChange.subscribe((tab) => {
      selected.push(tab);
      fixture.componentRef.setInput('state', { ...state, activeTab: tab });
      fixture.detectChanges();
    });

    tabs()[1].focus();
    for (const key of [
      'ArrowRight',
      'ArrowRight',
      'ArrowLeft',
      'Home',
      'End',
    ]) {
      const event = new KeyboardEvent('keydown', { key, cancelable: true });
      document.activeElement?.dispatchEvent(event);
      expect(event.defaultPrevented).toBeTrue();
      expect(document.activeElement?.id).toBe(
        `experience-tab-${selected.at(-1)}`,
      );
    }

    expect(selected).toEqual([
      'copilot',
      'overview',
      'copilot',
      'overview',
      'copilot',
    ]);
  });
});
