import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnDestroy,
  viewChild,
} from '@angular/core';
import {ThemeService} from '@cerbeor/sandbox-ui/theme';
import {defaultKeymap, history, historyKeymap} from '@codemirror/commands';
import {json} from '@codemirror/lang-json';
import {HighlightStyle, StreamLanguage, syntaxHighlighting} from '@codemirror/language';
import {Compartment, EditorState, Extension} from '@codemirror/state';
import {EditorView, keymap, placeholder as cmPlaceholder} from '@codemirror/view';
import {tags} from '@lezer/highlight';

/** Syntax the editor highlights. */
export type CodeEditorLanguage = 'hl7v2' | 'json' | 'none';

/**
 * HL7v2 tokens: the segment name at the start of a line, then the field `|`,
 * component `^`, repetition `~` and sub-component `&` separators and the
 * `\F\`, `\S\`, `\T\`, `\R\`, `\E\` and `\X..\` escapes.
 *
 * Built on first use, not at module load: a top-level call would keep
 * CodeMirror in the bundle of every app importing `/ui`, editor or not.
 */
let hl7v2: StreamLanguage<{atLineStart: boolean}> | undefined;

export function hl7v2Language(): StreamLanguage<{atLineStart: boolean}> {
  return (hl7v2 ??= StreamLanguage.define<{atLineStart: boolean}>({
    startState: () => ({atLineStart: true}),
    token(stream, state) {
      if (stream.sol()) {
        state.atLineStart = true;
      }

      if (state.atLineStart) {
        state.atLineStart = false;
        if (stream.match(/^[A-Z][A-Z0-9]{2}/)) {
          return 'keyword';
        }
      }

      const ch = stream.peek();
      if (ch === '|') {
        stream.next();
        return 'punctuation';
      }
      if (ch === '^') {
        stream.next();
        return 'operator';
      }
      if (ch === '~') {
        stream.next();
        return 'meta';
      }
      if (ch === '&') {
        stream.next();
        return 'atom';
      }

      if (ch === '\\') {
        stream.next();
        if (stream.match(/^[FSTRE]\\/) || stream.match(/^X[0-9A-Fa-f]*\\/)) {
          return 'escape';
        }
        return null;
      }

      stream.match(/^[^|^~&\\]+/);
      return null;
    },
  }));
}

function buildHighlightStyle(isDark: boolean): HighlightStyle {
  return HighlightStyle.define([
    {tag: tags.keyword, color: 'var(--p-primary-color)', fontWeight: 'bold'},
    {tag: tags.punctuation, color: isDark ? 'var(--p-orange-400)' : 'var(--p-orange-600)', fontWeight: 'bold'},
    {tag: tags.operator, color: isDark ? 'var(--p-cyan-400)' : 'var(--p-cyan-600)'},
    {tag: tags.meta, color: isDark ? 'var(--p-purple-400)' : 'var(--p-purple-600)'},
    {tag: tags.atom, color: isDark ? 'var(--p-teal-400)' : 'var(--p-teal-600)'},
    {tag: tags.escape, color: isDark ? 'var(--p-red-400)' : 'var(--p-red-600)', fontStyle: 'italic'},
    // JSON tokens
    {tag: tags.propertyName, color: isDark ? 'var(--p-cyan-400)' : 'var(--p-cyan-700)'},
    {tag: tags.string, color: isDark ? 'var(--p-green-400)' : 'var(--p-green-700)'},
    {tag: tags.number, color: isDark ? 'var(--p-orange-400)' : 'var(--p-orange-700)'},
    {tag: tags.bool, color: isDark ? 'var(--p-purple-400)' : 'var(--p-purple-600)', fontWeight: 'bold'},
    {tag: tags.null, color: isDark ? 'var(--p-red-400)' : 'var(--p-red-600)', fontStyle: 'italic'},
  ]);
}

function buildEditorTheme(isDark: boolean, height: string): Extension {
  return [
    EditorView.theme(
      {
        '&': {
          backgroundColor: 'var(--p-content-background)',
          color: 'var(--p-text-color)',
          border: '1px solid var(--p-content-border-color)',
          borderRadius: '6px',
          ...(height && height !== 'auto' ? {height} : {}),
        },
        '&.cm-focused': {
          outline: '1px solid var(--p-primary-color)',
          borderColor: 'var(--p-primary-color)',
        },
        '.cm-cursor': {
          borderLeftColor: 'var(--p-text-color)',
        },
        '.cm-selectionBackground': {
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
        },
        '&.cm-focused .cm-selectionBackground': {
          backgroundColor: isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 120, 0, 0.12)',
        },
        '.cm-content': {
          caretColor: 'var(--p-text-color)',
          padding: '0.5rem 0',
          fontFamily: "'Cascadia Code', 'Fira Code', 'Consolas', monospace",
          fontSize: '0.8rem',
        },
        '.cm-line': {
          padding: '0 0.75rem',
        },
        '.cm-placeholder': {
          color: 'var(--p-text-muted-color)',
        },
        '.cm-scroller': {
          overflow: 'auto',
        },
      },
      {dark: isDark},
    ),
    syntaxHighlighting(buildHighlightStyle(isDark)),
  ];
}

function languageExtension(language: CodeEditorLanguage): Extension {
  switch (language) {
    case 'json':
      return json();
    case 'hl7v2':
      return hl7v2Language();
    default:
      return [];
  }
}

/**
 * CodeMirror 6 editor for HL7v2 and JSON messages, with two-way binding on
 * `content`. Colours follow the PrimeNG tokens and the ThemeService light /
 * dark scheme, so it needs provideSandboxTheme.
 */
@Component({
  selector: 'sui-code-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="editor-container" #editorHost></div>`,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class CodeEditorComponent implements OnDestroy {
  private readonly theme = inject(ThemeService);

  readonly content = model('');
  readonly readonly = input(false);
  readonly placeholder = input('');
  /** CSS height of the editor; `auto` grows with the content. */
  readonly height = input('auto');
  readonly language = input<CodeEditorLanguage>('hl7v2');

  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');

  private view: EditorView | null = null;
  private readonly themeCompartment = new Compartment();
  private readonly readonlyCompartment = new Compartment();
  private readonly languageCompartment = new Compartment();
  private suppressSync = false;

  constructor() {
    afterNextRender(() => this.initEditor());

    effect(() => {
      const extension = buildEditorTheme(this.theme.darkMode(), this.height());
      this.view?.dispatch({effects: this.themeCompartment.reconfigure(extension)});
    });

    effect(() => {
      const editable = EditorView.editable.of(!this.readonly());
      this.view?.dispatch({effects: this.readonlyCompartment.reconfigure(editable)});
    });

    effect(() => {
      const extension = languageExtension(this.language());
      this.view?.dispatch({effects: this.languageCompartment.reconfigure(extension)});
    });

    effect(() => {
      const value = this.content();
      if (this.suppressSync) return;
      if (this.view && this.view.state.doc.toString() !== value) {
        this.view.dispatch({changes: {from: 0, to: this.view.state.doc.length, insert: value}});
      }
    });
  }

  private initEditor(): void {
    const state = EditorState.create({
      doc: this.content(),
      extensions: [
        history(),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        this.themeCompartment.of(buildEditorTheme(this.theme.darkMode(), this.height())),
        this.readonlyCompartment.of(EditorView.editable.of(!this.readonly())),
        this.languageCompartment.of(languageExtension(this.language())),
        cmPlaceholder(this.placeholder()),
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (!update.docChanged) return;
          const doc = update.state.doc.toString();
          if (this.content() !== doc) {
            this.suppressSync = true;
            this.content.set(doc);
            this.suppressSync = false;
          }
        }),
      ],
    });

    this.view = new EditorView({state, parent: this.editorHost().nativeElement});
  }

  ngOnDestroy(): void {
    this.view?.destroy();
    this.view = null;
  }
}
