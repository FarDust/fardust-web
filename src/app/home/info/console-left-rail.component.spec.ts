import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { createConsoleRailPrimaryItems } from './console-shell.data';
import { ConsoleLeftRailComponent } from './console-left-rail.component';

describe('ConsoleLeftRailComponent', () => {
  let fixture: ComponentFixture<ConsoleLeftRailComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConsoleLeftRailComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ConsoleLeftRailComponent);
    fixture.componentRef.setInput('primaryItems', []);
    fixture.componentRef.setInput('utilityItems', []);
    fixture.componentRef.setInput('focus', 'Machine Learning Engineering');
    fixture.componentRef.setInput('path', '~/fardust-web/experience');
    fixture.detectChanges();
  });

  it('renders the provided route path in the identity block', () => {
    const path = fixture.nativeElement.querySelector(
      '.console-rail__path',
    ) as HTMLElement | null;

    expect(path?.textContent?.trim()).toBe('~/fardust-web/experience');
  });

  it('marks only the active link as the current page', () => {
    fixture.componentRef.setInput(
      'primaryItems',
      createConsoleRailPrimaryItems('Experience'),
    );
    fixture.detectChanges();

    const current = fixture.nativeElement.querySelectorAll('[aria-current]');
    expect(current.length).toBe(1);
    expect(current[0].getAttribute('aria-current')).toBe('page');
    expect(current[0].getAttribute('href')).toBe('/experience');
  });
});
