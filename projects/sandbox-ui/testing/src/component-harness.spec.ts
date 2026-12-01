import {Component, inject, input} from '@angular/core';
import {ActivatedRoute} from '@angular/router';
import {activatedRouteStub, renderComponent} from './component-harness';

@Component({
  template: `
    <h2 class="title">{{ heading() }}</h2>
    <p class="tenant">{{ tenant }}</p>
    <button type="button" (click)="clicks = clicks + 1">Press</button>
    <span class="count">{{ clicks }}</span>
  `,
})
class SampleComponent {
  readonly heading = input('Untitled');
  readonly tenant = inject(ActivatedRoute).snapshot.params['tenantId'];
  clicks = 0;
}

describe('renderComponent', () => {
  it('sets inputs before the first render and exposes the route params', async () => {
    const h = await renderComponent(SampleComponent, {inputs: {heading: 'Patients'}, route: {tenantId: 3}});

    expect(h.text('.title')).toBe('Patients');
    expect(h.text('.tenant')).toBe('3');
  });

  it('clicks and re-renders', async () => {
    const h = await renderComponent(SampleComponent);

    h.click('button');

    expect(h.text('.count')).toBe('1');
    expect(h.queryAll('p').length).toBe(1);
    expect(h.query('.missing')).toBeNull();
    expect(h.text('.missing')).toBeNull();
  });

  it('says which selector matched nothing', async () => {
    const h = await renderComponent(SampleComponent);

    expect(() => h.click('.missing')).toThrowError(/no element matches "\.missing"/);
  });
});

describe('activatedRouteStub', () => {
  it('stringifies params and leaves undefined ones out', () => {
    const route = activatedRouteStub({tenantId: 3, facilityId: undefined, name: 'acme'});

    expect(route.snapshot.params).toEqual({tenantId: '3', name: 'acme'});
    expect(route.snapshot.paramMap.get('tenantId')).toBe('3');
  });
});
