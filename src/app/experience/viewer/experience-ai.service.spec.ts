import { TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import {
  EXPERIENCE_AI_ADAPTER,
  EXPERIENCE_AI_CONFIG,
} from './experience-ai-adapter';
import { ExperienceAiService } from './experience-ai.service';
import {
  ExperienceAiInsightRequest,
  ExperienceHoverTarget,
} from './experience-viewer.types';

describe('ExperienceAiService', () => {
  let service: ExperienceAiService;
  let adapter: {
    readiness: ReturnType<typeof signal>;
    reason: ReturnType<typeof signal>;
    warmUp: jasmine.Spy;
    generateInsight: jasmine.Spy;
  };

  const target: ExperienceHoverTarget = {
    id: 'target-1',
    pageNumber: 2,
    title: 'Impact signal',
    label: 'Built a recommendation system',
    sourceText: 'Built a recommendation system',
    kind: 'bullet',
    rect: { left: 0, top: 0, width: 100, height: 24 },
    context: ['Built a recommendation system', 'LATAM Airlines'],
    promptHint:
      'Translate this accomplishment into recruiter-facing impact, calling out delivery, scale, and technical maturity.',
  };

  beforeEach(() => {
    adapter = {
      readiness: signal('ready'),
      reason: signal('Local multimodal coprocessor ready'),
      warmUp: jasmine.createSpy().and.resolveTo(),
      generateInsight: jasmine.createSpy().and.resolveTo({
        text: 'This line shows direct ownership of a production recommendation surface.',
        modelId: 'test-local-model',
        generatedAt: Date.now(),
      }),
    };

    TestBed.configureTestingModule({
      providers: [
        ExperienceAiService,
        {
          provide: EXPERIENCE_AI_ADAPTER,
          useValue: adapter,
        },
        {
          provide: EXPERIENCE_AI_CONFIG,
          useValue: {
            modelId: 'test-local-model',
            cacheTtlMs: 60_000,
            maxNewTokens: 48,
          },
        },
      ],
    });

    service = TestBed.inject(ExperienceAiService);
  });

  it('should cache generated hover insights for one minute', async () => {
    await service.inspectTarget(target, 'data:image/png;base64,abc', 'nearby');
    await service.inspectTarget(target, 'data:image/png;base64,abc', 'nearby');

    expect(adapter.generateInsight).toHaveBeenCalledTimes(1);
    expect(service.hoverCard()?.state).toBe('cached');
    expect(service.cacheCount()).toBe(1);
  });

  it('should clear the hover insight cache on demand', async () => {
    await service.inspectTarget(target, 'data:image/png;base64,abc', 'nearby');
    service.clearCache();
    await service.inspectTarget(target, 'data:image/png;base64,abc', 'nearby');

    expect(adapter.generateInsight).toHaveBeenCalledTimes(2);
  });

  describe('superseded generations', () => {
    let finish: Array<(text: string) => void>;
    let emitToken: Array<(chunk: string) => void>;
    const inspect = (entry = target) =>
      service.inspectTarget(entry, 'data:image/png;base64,abc', 'nearby');

    beforeEach(() => {
      finish = [];
      emitToken = [];
      adapter.generateInsight.and.callFake(
        (request: ExperienceAiInsightRequest) => {
          emitToken.push((chunk) => request.onToken?.(chunk));
          return new Promise((resolve) =>
            finish.push((text) =>
              resolve({ text, modelId: 'test-local-model', generatedAt: 0 }),
            ),
          );
        },
      );
    });

    it('should keep the card closed when a late result arrives', async () => {
      const running = inspect();
      service.closeHoverCard();
      emitToken[0]('late');
      finish[0]('late note');
      await running;

      expect(service.hoverCard()).toBeNull();
    });

    it('should not let a closed generation write into a reopened card', async () => {
      const closed = inspect();
      service.closeHoverCard();
      const reopened = inspect();
      emitToken[0]('stale');
      finish[0]('stale note');
      await closed;

      expect(service.hoverCard()?.state).toBe('generating');
      expect(service.hoverCard()?.text).toBe('');

      finish[1]('fresh note');
      await reopened;
      expect(service.hoverCard()?.text).toBe('fresh note');
    });

    it('should keep the newer waiting phrase rotating when a stale note ends', async () => {
      jasmine.clock().install();
      try {
        const stale = inspect();
        const current = inspect({ ...target, id: 'target-2' });
        finish[0]('stale note');
        await stale;

        const phrase = service.hoverCard()?.waitingVerb;
        jasmine.clock().tick(950);
        expect(service.hoverCard()?.waitingVerb).not.toBe(phrase);

        finish[1]('current note');
        await current;
      } finally {
        jasmine.clock().uninstall();
      }
    });

    it('should abort only the requests of closed or replaced notes', () => {
      const signals = () =>
        adapter.generateInsight.calls
          .allArgs()
          .map(([request]) => request.signal.aborted);

      void inspect();
      void inspect({ ...target, id: 'target-2' });
      expect(signals()).toEqual([true, false]);

      service.closeHoverCard();
      expect(signals()).toEqual([true, true]);
    });

    it('should not let a late result replace a cached card', async () => {
      const first = inspect();
      finish[0]('first note');
      await first;

      const other = inspect({ ...target, id: 'target-2' });
      await inspect();
      finish[1]('other note');
      await other;

      expect(service.hoverCard()?.targetId).toBe('target-1');
      expect(service.hoverCard()?.text).toBe('first note');
    });
  });
});
