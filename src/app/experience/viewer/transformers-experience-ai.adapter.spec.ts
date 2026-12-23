import { TestBed } from '@angular/core/testing';
import { ExperienceAiInsightRequest } from './experience-viewer.types';
import { TransformersExperienceAiAdapter } from './transformers-experience-ai.adapter';

describe('TransformersExperienceAiAdapter', () => {
  let adapter: TransformersExperienceAiAdapter;
  let loadBundle: jasmine.Spy;

  const request: ExperienceAiInsightRequest = {
    target: {
      id: 'target-1',
      pageNumber: 1,
      title: 'Impact signal',
      label: 'Built a recommendation system',
      sourceText: 'Built a recommendation system',
      kind: 'bullet',
      rect: { left: 0, top: 0, width: 100, height: 24 },
      context: [],
      promptHint: 'Summarize the impact.',
    },
    imageDataUrl: 'data:image/png;base64,abc',
    nearbyText: 'nearby',
    recruiterFocus: 'platform',
  };

  const bundle = {
    hf: {
      RawImage: { read: () => Promise.resolve({}) },
      TextStreamer: class {},
    },
    processor: () => Promise.resolve({}),
    tokenizer: Object.assign(() => ({}), {
      batch_decode: () => ['Answer: Grounded note<|endoftext|>'],
    }),
    model: { generate: () => Promise.resolve([]) },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [TransformersExperienceAiAdapter],
    });
    adapter = TestBed.inject(TransformersExperienceAiAdapter);
    spyOn<any>(adapter, 'resolveSupport').and.returnValue({
      supported: true,
      reason: '',
    });
    loadBundle = spyOn<any>(adapter, 'loadBundle');
  });

  it('should load the model again after a failed load', async () => {
    loadBundle.and.returnValues(
      Promise.reject(new Error('network down')),
      Promise.resolve(bundle),
    );

    await expectAsync(adapter.warmUp()).toBeRejectedWithError('network down');
    expect(adapter.readiness()).toBe('error');
    expect(adapter.reason()).toBe('network down');

    await adapter.warmUp();
    expect(adapter.readiness()).toBe('ready');
    expect(loadBundle).toHaveBeenCalledTimes(2);
  });

  it('should await the load in flight when a note is requested', async () => {
    let finishLoad!: (value: typeof bundle) => void;
    loadBundle.and.returnValue(
      new Promise((resolve) => (finishLoad = resolve)),
    );

    const warmUp = adapter.warmUp();
    const insight = adapter.generateInsight(request);
    expect(adapter.readiness()).toBe('warming');
    finishLoad(bundle);

    await warmUp;
    expect((await insight).text).toBe('Grounded note');
    expect(loadBundle).toHaveBeenCalledTimes(1);
  });

  it('should generate only the current note once the model is ready', async () => {
    let finishLoad!: (value: typeof bundle) => void;
    loadBundle.and.returnValue(
      new Promise((resolve) => (finishLoad = resolve)),
    );
    const generate = spyOn(bundle.model, 'generate').and.callThrough();
    const left = new AbortController();
    const current = new AbortController();

    const leftNote = adapter.generateInsight({
      ...request,
      signal: left.signal,
    });
    const currentNote = adapter.generateInsight({
      ...request,
      signal: current.signal,
    });
    left.abort();
    finishLoad(bundle);

    await expectAsync(leftNote).toBeRejected();
    expect((await currentNote).text).toBe('Grounded note');
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('should report the load error to a request waiting on it', async () => {
    loadBundle.and.rejectWith(new Error('network down'));

    const results = await Promise.allSettled([
      adapter.warmUp(),
      adapter.generateInsight(request),
    ]);

    expect(results.map((result) => result.status)).toEqual([
      'rejected',
      'rejected',
    ]);
    expect((results[1] as PromiseRejectedResult).reason.message).toBe(
      'network down',
    );
  });
});
