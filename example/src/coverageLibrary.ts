import {
    createCodeBlockHtml,
    highlightAllCodeBlocks,
    normalizeCodeLanguage,
    placeCaretInCodeBlock,
    rehighlightActiveCodeBlock,
    setTextOffsetWithin,
    applyCodeBlockLanguage,
} from '../../src/utils/codeHighlight';
import { htmlToMarkdown, looksLikeMarkdown, markdownToHtml } from '../../src/utils/markdown';
import { normalizePastedHtml } from '../../src/utils/pasteHtml';
import { sanitizeHtml } from '../../src/utils/sanitizeHtml';
import { applyBindingsToElement, processBindings, resolveBinding } from '../../src/utils/bindings';
import { filesFromList, htmlCarriesDocument, readUploadUrl, uploadAccept, uploadFile } from '../../src/utils/uploadFile';
import {
    closestElement,
    deleteMarkerBeforeCaret,
    findTextBlock,
    getTextBeforeCaret,
    wrapLooseCaretBlock,
} from '../../src/utils/editorDom';
import {
    exitBlockquote,
    extendBlockquote,
    findBlockquote,
    toggleBlockquote,
    unwrapBlockquoteOnBackspace,
} from '../../src/utils/blockquote';
import {
    applyShortcut,
    checklistItemFromClick,
    chipBeforeCaret,
    editTable,
    insertCodeFence,
    normalizeChecklist,
    removeChipBeforeCaret,
} from '../../src/utils/blocks';
import { wrapSelectionAsComment } from '../../src/utils/comments';
import { focusOutlineItem } from '../../src/utils/documentStats';
import { selectMatch } from '../../src/utils/findReplace';
import { normalizeColor, toggleHighlight } from '../../src/utils/highlight';
import { pointAtOffset, rectAtOffset } from '../../src/utils/presence';
import {
    acceptChange,
    insertTrackedCharacter,
    readChange,
    rejectChange,
    trackBackwardDelete,
    trackForwardDelete,
} from '../../src/utils/trackChanges';

const user = { id: 'sam', name: 'Sam Chen' };

function mount(html: string): HTMLElement {
    const root = document.createElement('div');
    root.className = 'nodegeeks-react-wysiwyg-editor';
    root.contentEditable = 'true';
    root.innerHTML = html;
    document.body.appendChild(root);
    return root;
}

function selectInside(node: Node, start: number, end = start): void {
    const range = document.createRange();
    try {
        range.setStart(node, start);
        range.setEnd(node, end);
    } catch (error) {
        const length = node.nodeType === Node.TEXT_NODE ? (node.textContent || "").length : node.childNodes.length;
        throw new Error(`selectInside ${node.nodeName} length ${length} start ${start} end ${end}: ${(error as Error).message}`);
    }
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
}

function response(body: string, status = 200, location?: string): Response {
    return new Response(body, {
        status,
        headers: location ? { Location: location } : undefined,
    });
}

async function exerciseUploads(): Promise<void> {
    await readUploadUrl(response(JSON.stringify({ url: 'https://cdn.example/a.png' })));
    await readUploadUrl(response(JSON.stringify({ data: { href: '/media/a.png' } })));
    await readUploadUrl(response(JSON.stringify({ file: { src: 'blob:https://example/file' } })));
    await readUploadUrl(response('https://cdn.example/plain.png'));
    await readUploadUrl(response('', 201, 'https://cdn.example/created.png'));
    await readUploadUrl(response('{', 200, '/created.png')).catch(() => undefined);
    await readUploadUrl(response(JSON.stringify({ error: 'nope' }), 500)).catch(() => undefined);
    await readUploadUrl(response('no url', 502)).catch(() => undefined);
    await readUploadUrl(response(JSON.stringify({ url: 'javascript:alert(1)' }))).catch(() => undefined);
    await readUploadUrl(response(JSON.stringify('https://cdn.example/string.png')));
    await readUploadUrl(response(JSON.stringify({ nested: { url: 'https://cdn.example/deep.png' } }))).catch(() => undefined);

    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await uploadFile(async () => ' https://cdn.example/fn.png ', file);
    await uploadFile(async () => '  ', file).catch(() => undefined);

    const originalFetch = window.fetch;
    window.fetch = async () => response(JSON.stringify({ url: 'https://cdn.example/posted.png' }));
    try {
        await uploadFile('/coverage-upload', file);
        await uploadFile({
            endpoint: '/coverage-upload',
            field: 'asset',
            fields: { folder: 'docs' },
            headers: { 'X-Test': '1' },
            accept: 'image/png',
        }, file);
        await uploadFile({
            endpoint: '/coverage-upload',
            headers: async () => ({ 'X-Test': '2' }),
            readUrl: async () => 'https://cdn.example/custom.png',
        }, file);
        await uploadFile({ endpoint: '' }, file).catch(() => undefined);
    } finally {
        window.fetch = originalFetch;
    }

    uploadAccept(undefined);
    uploadAccept(async () => 'https://cdn.example/x');
    uploadAccept('/upload');
    uploadAccept({ endpoint: '/upload' });
    uploadAccept({ endpoint: '/upload', accept: 'image/png' });
    filesFromList(null);
    filesFromList([file]);
    htmlCarriesDocument('<p>Hi</p>');
    htmlCarriesDocument('');
}

function exerciseMarkdown(): void {
    looksLikeMarkdown('');
    looksLikeMarkdown('- item');
    looksLikeMarkdown('# Title\n\n- [x] Done');
    looksLikeMarkdown('- one\n- two');
    markdownToHtml([
        '',
        '# Heading ![logo](https://cdn.example/logo.png) [Docs](https://example.com) `code` **bold** ~~strike~~ *em*',
        '```',
        'plain',
        '```',
        '```bash',
        'echo hi',
        '```',
        '---',
        '| Only | Divider |',
        '| --- | --- |',
        '| A | B |',
        '| 1 | 2 |',
        '> **Note**',
        '> Remember this',
        '> **Warning**',
        '> ',
        '> quoted line',
        '- [ ] open',
        '- [x] shut',
        '1. first',
        '2. second',
        '- bullet',
        '* star',
        'plain paragraph',
        'continues',
    ].join('\n'));
    markdownToHtml('| --- | --- |');
    htmlToMarkdown('');
    htmlToMarkdown('loose text<!--c--><p>Para <strong>b</strong> <b>bb</b> <em>i</em> <i>ii</i> <s>s</s> <strike>st</strike> <del>gone</del> <code>x</code> <a href="https://example.com">link</a> <img src="https://cdn.example/a.png" alt="pic"> <br> <ins>kept</ins> <span>span</span><!--inside--></p><h2>Head</h2><blockquote>Quote<br>line</blockquote><hr><pre data-language="bash"><code>echo hi\n</code></pre><pre>raw</pre><ul class="wysiwyg-checklist"><li data-checked="true">Done<ul><li>Nested</li></ul></li><li data-checked="false">Open</li></ul><ol><li>One</li></ol><table></table><table><tr><th>H</th></tr><tr><td>C</td></tr></table><div class="wysiwyg-callout" data-callout="tip"><p>Tip body</p></div><div class="wysiwyg-callout"><p>Default</p></div><div class="wysiwyg-callout" data-callout="other"><p>Other</p></div><section>Loose</section>');
}

function exercisePasteAndSanitize(): void {
    normalizePastedHtml('');
    normalizePastedHtml([
        '<p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">1.<span>&nbsp;</span></span>One</p>',
        '<p class="MsoListParagraph" style="mso-list:l0 level2 lfo1"><span style="mso-list:Ignore">a.<span>&nbsp;</span></span>Nested</p>',
        '<p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">2.<span>&nbsp;</span></span>Two</p>',
    ].join(''));
    normalizePastedHtml([
        '<!-- hidden -->',
        '<p class="MsoTitle">Title</p>',
        '<p class="MsoSubtitle">Subtitle</p>',
        '<p class="MsoHeading1">Heading</p>',
        '<b style="font-weight:normal">plain</b>',
        '<span style="font-weight:700;font-style:italic;text-decoration:underline;color:#112233;background-color:#ffeeaa">styled</span>',
        '<span style="text-decoration:line-through">struck</span>',
        '<span style="background:transparent">clear</span>',
        '<font>font</font>',
        '<i>italic</i>',
        '<a href="https://example.com" target="_blank">link</a>',
        '<a>no href</a>',
        '<img src="https://cdn.example/a.png" alt="pic" width="10" height="12">',
        '<v:imagedata src="https://cdn.example/draw.png"></v:imagedata>',
        '<v:imagedata></v:imagedata>',
        '<br><hr>',
        '<table><tr><td colspan="2" rowspan="3">cell</td></tr></table>',
        '<custom>kept text</custom>',
        '<script>alert(1)</script>',
        '<ul><li>already</li></ul>',
        '<li>Loose one</li>',
        '<li>Loose two</li>',
        '<p class="MsoListParagraph" style="mso-list:l0 level1">loose item</p>',
        '<p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">1.<span>&nbsp;</span></span>One</p>',
        '<p class="MsoListParagraph" style="mso-list:l0 level2 lfo1"><span style="mso-list:Ignore">a.<span>&nbsp;</span></span>Nested</p>',
        '<p class="MsoListParagraph" style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">2.<span>&nbsp;</span></span>Two</p>',
    ].join(''));

    sanitizeHtml('');
    sanitizeHtml('<a href="https://example.com" target="_blank">safe</a>');
    sanitizeHtml('<a href="https://example.com" target="_self">self</a>');
    sanitizeHtml('<a href="">empty</a>');
    sanitizeHtml('<a href="#local">hash</a>');
    sanitizeHtml('<a href="/relative">rel</a>');
    sanitizeHtml('<a href="javascript:alert(1)">bad</a>');
    sanitizeHtml('<p style="behavior:url(x)">styled</p>');
    sanitizeHtml('<p onclick="alert(1)">attr</p>');
    sanitizeHtml('<span data-mention-kind="robot" contenteditable="true">chip</span>');
    sanitizeHtml('<li data-checked="maybe">item</li>');
    sanitizeHtml('<div data-callout="other">callout</div>');
    sanitizeHtml('<span data-comment-id="bad id">comment</span>');
    sanitizeHtml('<ins data-change-id="chg-1" data-change-author="sam" data-change-at="yesterday">ins</ins>');
    sanitizeHtml('<ins data-change-at="2024-01-02T03:04:05Z">ok</ins>');
    sanitizeHtml('<section>Only text</section>');
    sanitizeHtml('<section><b>One</b><i>Two</i></section>');
    sanitizeHtml('<!--comment--><p>After</p>');
    sanitizeHtml('<script>x</script><iframe></iframe>');
}

function exerciseDomHelpers(): void {
    resolveBinding({ user: { name: 'Ada' } }, 'user.name');
    resolveBinding({ user: { name: 'Ada' } }, 'user.missing');
    resolveBinding({}, 'nope');
    processBindings('', {});
    processBindings('Hi {{user.name}} and {{missing}}', { user: { name: 'Ada' } });

    const bound = mount('<span class="template-binding">x</span><span class="template-binding" data-binding="user.name">old</span><span class="template-binding" data-binding="missing">old</span>');
    applyBindingsToElement(bound, { user: { name: 'Ada' } });

    const root = mount('<p id="block">Hello <strong>world</strong></p>');
    const text = root.querySelector('strong')?.firstChild || null;
    closestElement(text, 'strong', root);
    closestElement(text, 'table', root);
    closestElement(null, 'p', root);
    findTextBlock(text, root);

    const loose = mount('loose text');
    const looseText = loose.firstChild as Text;
    selectInside(looseText, 2);
    wrapLooseCaretBlock(loose);
    window.getSelection()?.removeAllRanges();
    wrapLooseCaretBlock(loose);
    getTextBeforeCaret(root);
    selectInside(root.querySelector('p') as HTMLElement, 0);
    getTextBeforeCaret(root);

    const markerRoot = mount('<p>ab</p>');
    const markerText = markerRoot.querySelector('p')?.firstChild as Text;
    selectInside(markerText, 1);
    deleteMarkerBeforeCaret('`');
    selectInside(markerText, 2);
    deleteMarkerBeforeCaret('zz');
    selectInside(markerRoot.querySelector('p') as HTMLElement, 0);
    deleteMarkerBeforeCaret('a');
    window.getSelection()?.removeAllRanges();
    deleteMarkerBeforeCaret('a');

    normalizeCodeLanguage(null);
    normalizeCodeLanguage('  ');
    normalizeCodeLanguage('JS');
    normalizeCodeLanguage('unknown-lang');
    createCodeBlockHtml();
    createCodeBlockHtml('python', 'print(1)');

    const pre = document.createElement('pre');
    pre.textContent = 'const n = 1;';
    root.appendChild(pre);
    applyCodeBlockLanguage(pre, 'javascript');
    highlightAllCodeBlocks(root);
    placeCaretInCodeBlock(pre);
    rehighlightActiveCodeBlock(pre);
    const bare = document.createElement('pre');
    bare.className = 'wysiwyg-code-block';
    bare.textContent = 'no code child';
    root.appendChild(bare);
    rehighlightActiveCodeBlock(bare);

    const code = pre.querySelector('code') as HTMLElement;
    setTextOffsetWithin(code, 0);
    setTextOffsetWithin(code, 400);

    normalizeChecklist(mount('<ul class="wysiwyg-checklist"><li>missing</li><li data-checked="true">ok</li></ul>'));
    chipBeforeCaret();
    window.getSelection()?.removeAllRanges();
    chipBeforeCaret();

    const detached = document.createElement('td');
    editTable(detached, 'row-delete');
    const tableRoot = mount('<table><tr><th colspan="2">H</th></tr><tr><td style="color:red">A</td><td>B</td></tr></table>');
    const header = tableRoot.querySelector('th') as HTMLTableCellElement;
    editTable(header, 'header');
    editTable(tableRoot.querySelector('td') as HTMLTableCellElement, 'merge');
    const only = mount('<table><tr><td>solo</td></tr></table>');
    editTable(only.querySelector('td') as HTMLTableCellElement, 'col-delete');
    const lastRow = mount('<table><tr><td>solo</td></tr></table>');
    editTable(lastRow.querySelector('td') as HTMLTableCellElement, 'row-delete');

    const emptyFence = mount('<p></p>');
    selectInside(emptyFence.querySelector('p') as HTMLElement, 0);
    insertCodeFence(emptyFence);
    const fence = mount('<p>``</p>');
    const fenceText = fence.querySelector('p')?.firstChild as Text;
    selectInside(fenceText, 2);
    insertCodeFence(fence);
    applyShortcut({ type: 'code' }, '```');

    focusOutlineItem(root, 9);
    const headingRoot = mount('<h1>Title</h1>');
    focusOutlineItem(headingRoot, 0);

    const matchRoot = mount('<p>alpha</p>');
    const matchText = matchRoot.querySelector('p')?.firstChild as Text;
    selectMatch({ node: matchText, start: 0, end: 2 });

    normalizeColor('#0a0');
    normalizeColor('#00aa00');
    normalizeColor('rgb(1, 2, 3)');
    normalizeColor('nope');
    const highlightRoot = mount('<p><span>plain</span><span style="background-color:#fff3a3">marked</span></p>');
    const plain = highlightRoot.querySelector('span')?.firstChild as Text;
    selectInside(plain, 0, 5);
    const originalExec = document.execCommand.bind(document);
    document.execCommand = ((command: string, show?: boolean, value?: string) => {
        if (command === 'hiliteColor') return false;
        return originalExec(command, show, value);
    }) as typeof document.execCommand;
    try {
        toggleHighlight(highlightRoot, '#fff3a3');
        window.getSelection()?.removeAllRanges();
        toggleHighlight(highlightRoot, 'not-a-color');
    } finally {
        document.execCommand = originalExec;
    }
    const emptyHighlight = mount('');
    selectInside(emptyHighlight, 0);
    toggleHighlight(emptyHighlight, '#fff3a3');

    pointAtOffset(mount(''), 0);
    pointAtOffset(mount('<p></p>'), 4);
    rectAtOffset(mount(''), 0);
    rectAtOffset(headingRoot, 99);
}

function exerciseQuotesAndReview(): void {
    window.getSelection()?.removeAllRanges();
    const orphan = mount('<p>No quote</p>');
    selectInside(orphan.querySelector('p')?.firstChild as Text, 1);
    extendBlockquote(orphan);
    exitBlockquote(orphan);
    unwrapBlockquoteOnBackspace(orphan);
    findBlockquote(orphan, orphan);

    const quote = mount('<blockquote>bare text</blockquote>');
    const bare = quote.querySelector('blockquote') as HTMLElement;
    const bareText = bare.firstChild as Text;
    selectInside(bareText, 0);
    extendBlockquote(quote);
    selectInside((quote.querySelector('blockquote p') as HTMLElement).firstChild || quote.querySelector('blockquote p') as HTMLElement, 0);
    exitBlockquote(quote);

    const emptyQuote = mount('<blockquote><p><br></p></blockquote>');
    const emptyBlock = emptyQuote.querySelector('p') as HTMLElement;
    selectInside(emptyBlock, 0);
    exitBlockquote(emptyQuote);

    const later = mount('<blockquote><p>First</p><p><br></p></blockquote>');
    const second = later.querySelectorAll('p')[1];
    selectInside(second, 0);
    unwrapBlockquoteOnBackspace(later);

    const outside = mount('<p>Outside</p>');
    window.getSelection()?.removeAllRanges();
    toggleBlockquote(outside);
    const codeQuote = mount('<pre class="wysiwyg-code-block"><code>code</code></pre>');
    selectInside(codeQuote.querySelector('code') as HTMLElement, 0);
    toggleBlockquote(codeQuote);
    const cell = mount('<table><tr><td>cell</td></tr></table>');
    selectInside(cell.querySelector('td') as HTMLElement, 0);
    toggleBlockquote(cell);
    const loose = mount('loose');
    selectInside(loose.firstChild as Text, 1);
    toggleBlockquote(loose);

    const commentRoot = mount('<p>Hello <strong>wide</strong> comment</p>');
    window.getSelection()?.removeAllRanges();
    wrapSelectionAsComment('cmt-none');
    const paragraph = commentRoot.querySelector('p') as HTMLElement;
    const range = document.createRange();
    range.setStart(paragraph.firstChild as Text, 0);
    range.setEnd(paragraph.querySelector('strong')?.firstChild as Text, 2);
    wrapSelectionAsComment('cmt-wide', range);
    const blank = mount('<p> </p>');
    const blankRange = document.createRange();
    blankRange.selectNodeContents(blank.querySelector('p') as HTMLElement);
    wrapSelectionAsComment('cmt-blank', blankRange);

    const change = mount('<p><del class="wysiwyg-change" data-change-id="chg-del">gone</del><ins class="wysiwyg-change" data-change-id="chg-1" data-change-author="sam">kept</ins><span>plain</span></p>');
    readChange(change.querySelector('span') as HTMLElement);
    acceptChange(change.querySelector('span') as HTMLElement);
    rejectChange(change.querySelector('span') as HTMLElement);
    acceptChange(change.querySelector('del') as HTMLElement);
    rejectChange(change.querySelector('ins') as HTMLElement);
    const rejected = mount('<p><del class="wysiwyg-change" data-change-id="chg-back">back</del></p>');
    rejectChange(rejected.querySelector('del') as HTMLElement);

    const typed = mount('<p>Hi</p>');
    const typedText = typed.querySelector('p')?.firstChild as Text;
    selectInside(typedText, 2);
    insertTrackedCharacter('!', user);
    insertTrackedCharacter('?', user);
    const ins = typed.querySelector('ins') as HTMLElement;
    selectInside(ins, ins.childNodes.length);
    insertTrackedCharacter('.', user);

    const across = mount('<p>Hello <em>world</em></p>');
    const acrossRange = document.createRange();
    acrossRange.setStart(across.querySelector('p')?.firstChild as Text, 1);
    acrossRange.setEnd(across.querySelector('em')?.firstChild as Text, 2);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(acrossRange);
    insertTrackedCharacter('Z', user);

    const back = mount('<p>Hello</p><p>Next</p>');
    const nextText = back.querySelectorAll('p')[1].firstChild as Text;
    selectInside(nextText, 0);
    trackBackwardDelete(back, user);
    const firstText = back.querySelector('p')?.firstChild as Text;
    selectInside(firstText, 1);
    trackBackwardDelete(back, user);
    trackBackwardDelete(back, user);

    const forward = mount('<p>Hello</p><p>Next</p>');
    const start = forward.querySelector('p')?.firstChild as Text;
    selectInside(start, start.textContent?.length || 0);
    trackForwardDelete(forward, user);
    selectInside(start, 0);
    trackForwardDelete(forward, user);

    const own = mount('<p><ins class="wysiwyg-change" data-change-author="sam">ab</ins></p>');
    const ownText = own.querySelector('ins')?.firstChild as Text;
    selectInside(ownText, 1);
    trackBackwardDelete(own, user);
    const emptied = mount('<p><ins class="wysiwyg-change" data-change-author="sam">a</ins></p>');
    selectInside(emptied.querySelector('ins')?.firstChild as Text, 1);
    trackBackwardDelete(emptied, user);

    const marked = mount('<p><del class="wysiwyg-change">z</del>tail</p>');
    const delText = marked.querySelector('del')?.firstChild as Text;
    selectInside(delText, 1);
    trackBackwardDelete(marked, user);
    selectInside(delText, 0);
    trackForwardDelete(marked, user);

    const selected = mount('<p>Hello</p>');
    selectInside(selected.querySelector('p')?.firstChild as Text, 0, 2);
    trackBackwardDelete(selected, user);
    const selectedText = document.createTreeWalker(selected, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
    if (selectedText && (selectedText.textContent || "").length > 0) {
        selectInside(selectedText, 0, 1);
        trackForwardDelete(selected, user);
    }

    window.getSelection()?.removeAllRanges();
    trackBackwardDelete(selected, user);
    trackForwardDelete(selected, user);
    insertTrackedCharacter('Q', user);
    const startOnly = mount('<p>Hi</p>');
    selectInside(startOnly.querySelector('p')?.firstChild as Text, 0);
    trackBackwardDelete(startOnly, user);
    const endOnly = mount('<p>Hi</p>');
    const endText = endOnly.querySelector('p')?.firstChild as Text;
    selectInside(endText, endText.textContent?.length || 0);
    trackForwardDelete(endOnly, user);
}

function withSelection(stub: Selection | null, run: () => void): void {
    const original = window.getSelection.bind(window);
    window.getSelection = () => stub;
    try {
        run();
    } finally {
        window.getSelection = original;
    }
}

function caretOffsetOutside(quoteRoot: HTMLElement): void {
    const outside = quoteRoot.parentElement || quoteRoot;
    selectInside(outside, 0);
    unwrapBlockquoteOnBackspace(quoteRoot);
}

function exerciseGuards(): void {
    const root = mount('<p>Hello <span style="background-color:#fff3a3">marked</span> tail</p><p>Second line</p>');
    const outside = mount('<p>Elsewhere</p>');
    selectInside(outside.querySelector('p')?.firstChild as Text, 1);
    getTextBeforeCaret(root);

    const marker = mount('<p>ab</p>');
    selectInside(marker.querySelector('p')?.firstChild as Text, 0);
    deleteMarkerBeforeCaret('abc');

    const comment = document.createComment('note');
    root.appendChild(comment);
    try {
        selectInside(comment, 0);
        chipBeforeCaret();
    } catch {
        // A comment node cannot hold the caret in every browser.
    }

    const chipRoot = mount('<p><span class="wysiwyg-chip">@Sam</span>Hi</p>');
    const chipText = chipRoot.querySelector('p')?.lastChild as Text;
    selectInside(chipText, 0);
    removeChipBeforeCaret();

    const plainTable = mount('<table><tr><td>A</td><td>B</td></tr></table>');
    editTable(plainTable.querySelector('td') as HTMLTableCellElement, 'header');
    applyShortcut({ type: 'bullet' }, '-');

    const item = mount('<ul class="wysiwyg-checklist"><li data-checked="false">Task</li></ul>').querySelector('li') as HTMLElement;
    checklistItemFromClick({ clientX: 0, target: item });
    checklistItemFromClick({ clientX: 0, target: document });

    const marked = root.querySelector('span')?.firstChild as Text;
    const originalIntersects = Range.prototype.intersectsNode;
    Range.prototype.intersectsNode = () => false;
    try {
        selectInside(marked, 1);
        toggleHighlight(root, '#b6f2a0');
    } finally {
        Range.prototype.intersectsNode = originalIntersects;
    }
    selectInside(marked, 1);
    toggleHighlight(root, '#fff3a3');
    selectInside(marked, 0, 3);
    toggleHighlight(root, '#fff3a3');
    const wide = root.querySelector('p') as HTMLElement;
    const wideRange = document.createRange();
    wideRange.setStart(wide.firstChild as Text, 1);
    wideRange.setEnd(wide.lastChild as Text, 2);
    const selection = window.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(wideRange);
    toggleHighlight(root, '#b6f2a0');

    const detached = document.createElement('span');
    detached.style.backgroundColor = '#fff3a3';
    detached.textContent = 'gone';
    const holder = mount('<p>Hold</p>');
    holder.querySelector('p')?.appendChild(detached);
    selectInside(detached.firstChild as Text, 0, 2);
    detached.remove();
    toggleHighlight(holder, '#fff3a3');

    htmlToMarkdown('<p>Hi<!--inside--></p>');
    const blank = mount('<p> </p>');
    selectInside(blank.querySelector('p')?.firstChild as Text, 0, 1);
    wrapSelectionAsComment('cmt-space');
    removeChipBeforeCaret();

    const quote = mount('<blockquote></blockquote>');
    selectInside(quote.querySelector('blockquote') as HTMLElement, 0);
    extendBlockquote(quote);

    const coded = mount('<pre class="wysiwyg-code-block"><code><blockquote><p>Quoted</p></blockquote></code></pre>');
    selectInside(coded.querySelector('p')?.firstChild as Text, 0);
    exitBlockquote(coded);

    const directQuote = mount('<blockquote><p>Direct</p></blockquote>');
    selectInside(directQuote.querySelector('blockquote') as HTMLElement, 0);
    unwrapBlockquoteOnBackspace(directQuote);

    const wideQuote = mount('<blockquote><p>Hello</p><p>World</p></blockquote>');
    const wideQuoteRange = document.createRange();
    wideQuoteRange.setStart(wideQuote.querySelector('p')?.firstChild as Text, 0);
    wideQuoteRange.setEnd(wideQuote.querySelectorAll('p')[1].firstChild as Text, 2);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(wideQuoteRange);
    unwrapBlockquoteOnBackspace(wideQuote);
    caretOffsetOutside(wideQuote);

    const mid = mount('<blockquote><p>Hello</p></blockquote>');
    selectInside(mid.querySelector('p')?.firstChild as Text, 2);
    unwrapBlockquoteOnBackspace(mid);
    const filled = mount('<blockquote><p>First</p><p>Second</p></blockquote>');
    selectInside(filled.querySelectorAll('p')[1].firstChild as Text, 0);
    unwrapBlockquoteOnBackspace(filled);
    const emptied = mount('<blockquote><p><br></p><p><br></p></blockquote>');
    selectInside(emptied.querySelectorAll('p')[1], 0);
    unwrapBlockquoteOnBackspace(emptied);

    const looseHost = mount('<div><span>inline</span></div>');
    selectInside(looseHost.querySelector('span') as HTMLElement, 0);
    toggleBlockquote(looseHost);

    const forward = mount('<p>Hello</p>');
    selectInside(forward.querySelector('p')?.firstChild as Text, 0, 2);
    trackForwardDelete(forward, user);
    const own = mount('<p><ins class="wysiwyg-change" data-change-author="sam">ab</ins></p>');
    selectInside(own.querySelector('ins') as HTMLElement, 0);
    insertTrackedCharacter('!', user);

    const bare = document.createElement('pre');
    bare.className = 'wysiwyg-code-block';
    bare.textContent = 'code';
    root.appendChild(bare);

    withSelection(null, () => {
        placeCaretInCodeBlock(bare);
        setTextOffsetWithin(bare, 0);
        selectMatch({ node: marked, start: 0, end: 1 });
        focusOutlineItem(mount('<h1>Title</h1>'), 0);
        placeCaretInCodeBlock(bare);
        extendBlockquote(quote);
        exitBlockquote(quote);
        unwrapBlockquoteOnBackspace(quote);
        insertTrackedCharacter('x', user);
        trackBackwardDelete(root, user);
        trackForwardDelete(root, user);
        chipBeforeCaret();
        getTextBeforeCaret(root);
        wrapLooseCaretBlock(root);
        deleteMarkerBeforeCaret('a');
        toggleHighlight(root, '#fff3a3');
    });

    const anchorQuote = mount('<blockquote><p>Stay</p></blockquote>');
    selectInside(anchorQuote.querySelector('blockquote') as HTMLElement, 0);
    toggleBlockquote(anchorQuote);

    withSelection(null, () => {
        toggleBlockquote(mount('<p>No caret</p>'));
    });

    const tracked = mount('<p>Hello</p>');
    selectInside(tracked.querySelector('p')?.firstChild as Text, 2);
    const live = document.getSelection();
    const originalGetSelection = window.getSelection.bind(window);
    let selectionCalls = 0;
    window.getSelection = () => {
        selectionCalls += 1;
        return selectionCalls <= 3 ? live : null;
    };
    try {
        insertTrackedCharacter('Z', user);
    } finally {
        window.getSelection = originalGetSelection;
    }

    const emptyAnchor = {
        rangeCount: 1,
        isCollapsed: true,
        anchorNode: null,
        getRangeAt: () => live?.getRangeAt(0),
        removeAllRanges: () => undefined,
        addRange: () => undefined,
    } as unknown as Selection;
    withSelection(emptyAnchor, () => {
        insertTrackedCharacter('Y', user);
    });
}

export async function runLibraryCoverage(): Promise<string> {
    exerciseMarkdown();
    exercisePasteAndSanitize();
    exerciseDomHelpers();
    exerciseQuotesAndReview();
    exerciseGuards();
    await exerciseUploads();
    return 'ok';
}
