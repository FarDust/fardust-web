import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  PretextTextComponent,
  restoreSourceText,
} from './pretext-text.component';

@Component({
  imports: [PretextTextComponent],
  template: `<div
    style="width: 600px; font: 700 13px monospace; letter-spacing: 3px; text-transform: uppercase"
  >
    <app-pretext-text
      [text]="'Embedding space'"
      [noWrap]="true"
    ></app-pretext-text>
  </div>`,
})
class HostComponent {}

describe('PretextTextComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
  });

  it('reserves room for letter spacing and the CSS text transform', () => {
    const surface: HTMLElement = fixture.nativeElement.querySelector(
      '.pretext-text__surface',
    );

    expect(surface.clientWidth).toBeGreaterThan(0);
    expect(surface.scrollWidth).toBeLessThanOrEqual(surface.clientWidth + 1);
  });

  it('keeps the source text of a single line', () => {
    expect(fixture.nativeElement.textContent.trim()).toBe('Embedding space');
  });

  it('keeps the source text of wrapped and repeated lines', () => {
    const lines = [{ text: 'GO ' }, { text: 'GO ' }, { text: 'HOME' }];

    expect(
      restoreSourceText(lines, 'Go go home', 'GO GO HOME').map((l) => l.text),
    ).toEqual(['Go ', 'go ', 'home']);
  });

  it('keeps the measured lines when the transform changes the length', () => {
    const lines = [{ text: 'STRASSE' }];

    expect(restoreSourceText(lines, 'stra\u00dfe', 'STRASSE')).toBe(lines);
  });
});
