// @spec:034-framework-wrappers
// The wrappers inside Angular forms, through TestBed: the shipped
// partial-Ivy output (JIT fallback) with reactive and template-driven forms,
// a bound input and the disabled state. happy-dom has no attachInternals, so
// the elements are plain stand-ins that keep the properties the accessors
// read and write; the real form-associated elements are exercised in
// Chromium by the elements suites.
import '@angular/compiler';
import type { Type } from '@angular/core';
import { Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

class FieldStandIn extends HTMLElement {
  value: unknown = '';
  checked = false;
  disabled = false;
  label = '';
}

for (const tag of ['ki-input', 'ki-checkbox']) {
  if (!customElements.get(tag)) customElements.define(tag, class extends FieldStandIn {});
}

const { BooleanValueAccessor, KiCheckbox, KiInput, TextValueAccessor } = (await import(
  // @ts-expect-error -- built artifact, no bundled types at this path
  '../dist/fesm2022/kimen-angular.mjs'
)) as Record<
  'BooleanValueAccessor' | 'KiCheckbox' | 'KiInput' | 'TextValueAccessor',
  Type<unknown>
>;

beforeAll(() => {
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
});

afterEach(() => {
  TestBed.resetTestingModule();
});

function mount<T>(host: Type<T>) {
  TestBed.configureTestingModule({
    imports: [host],
    providers: [provideZonelessChangeDetection()],
  });
  const fixture = TestBed.createComponent(host);
  fixture.detectChanges();
  return fixture;
}

function field(root: unknown, tag: string): FieldStandIn {
  const element = (root as HTMLElement).querySelector<FieldStandIn>(tag);
  if (!element) throw new Error(`Missing ${tag}`);
  return element;
}

describe('angular forms through TestBed', () => {
  it('S14 binds a reactive form control to ki-input both ways and through its disabled state', async () => {
    @Component({
      imports: [ReactiveFormsModule, KiInput, TextValueAccessor],
      template: `<ki-input label="Name" [formControl]="name"></ki-input>`,
    })
    class HostComponent {
      name = new FormControl('Ada');
    }

    const fixture = mount(HostComponent);
    await fixture.whenStable();
    const input = field(fixture.nativeElement, 'ki-input');
    expect(input.value).toBe('Ada');
    expect(input.label).toBe('Name');

    input.value = 'Grace';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(fixture.componentInstance.name.value).toBe('Grace');

    fixture.componentInstance.name.setValue('Hopper');
    expect(input.value).toBe('Hopper');

    fixture.componentInstance.name.disable();
    expect(input.disabled).toBe(true);
    fixture.componentInstance.name.enable();
    expect(input.disabled).toBe(false);
  });

  it('S14 marks the control touched when focus leaves ki-input', async () => {
    @Component({
      imports: [ReactiveFormsModule, KiInput, TextValueAccessor],
      template: `<ki-input label="Name" [formControl]="name"></ki-input>`,
    })
    class HostComponent {
      name = new FormControl('');
    }

    const fixture = mount(HostComponent);
    await fixture.whenStable();
    expect(fixture.componentInstance.name.touched).toBe(false);
    field(fixture.nativeElement, 'ki-input').dispatchEvent(new FocusEvent('focusout'));
    expect(fixture.componentInstance.name.touched).toBe(true);
  });

  it('S14 binds ngModel to ki-checkbox through the change event', async () => {
    @Component({
      imports: [FormsModule, KiCheckbox, BooleanValueAccessor],
      template: `<ki-checkbox [(ngModel)]="notify">Email notifications</ki-checkbox>`,
    })
    class HostComponent {
      notify = true;
    }

    const fixture = mount(HostComponent);
    await fixture.whenStable();
    const checkbox = field(fixture.nativeElement, 'ki-checkbox');
    expect(checkbox.checked).toBe(true);

    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    expect(fixture.componentInstance.notify).toBe(false);
  });
});
