import { TestBed } from '@angular/core/testing';
import { PretextTextComponent } from '../../pretext/pretext-text.component';
import { ExperienceHoverCardComponent } from './experience-hover-card.component';

describe('ExperienceHoverCardComponent', () => {
  it('should keep the rotating phrase out of the live region', async () => {
    await TestBed.configureTestingModule({
      declarations: [ExperienceHoverCardComponent],
      imports: [PretextTextComponent],
    }).compileComponents();
    const fixture = TestBed.createComponent(ExperienceHoverCardComponent);
    fixture.componentRef.setInput('card', {
      targetId: 'target-1',
      title: 'Impact signal',
      pageNumber: 1,
      state: 'generating',
      text: '',
      waitingVerb: 'triangulating',
      provenance: '',
    });
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector(
      '[aria-live="polite"]',
    ) as HTMLElement;
    const phrase = card.querySelector('[aria-hidden="true"]');
    expect(phrase?.textContent).toContain('triangulating');

    phrase?.remove();
    expect(card.textContent).not.toContain('triangulating');
    expect(card.textContent).toContain('Preparing in-place recruiter summary');
  });
});
