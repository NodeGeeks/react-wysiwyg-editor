import AppLayout from '@cloudscape-design/components/app-layout';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import ColumnLayout from '@cloudscape-design/components/column-layout';
import Container from '@cloudscape-design/components/container';
import ContentLayout from '@cloudscape-design/components/content-layout';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import Link from '@cloudscape-design/components/link';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Tabs from '@cloudscape-design/components/tabs';
import TextContent from '@cloudscape-design/components/text-content';
import '@cloudscape-design/global-styles/index.css';
import { useMemo, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { WysiwygEditor, type Bindings, type CommentThread } from '../../src';
import '../../src/styles.css';
import './App.css';
import CoverageHarness from './pages/CoverageHarness';
import DomPlayground from './pages/DomPlayground';
import WysiwygPlayground from './pages/WysiwygPlayground';
import { Scenario, ScenarioId, scenarios } from './scenarios';

function flattenBindings(
  value: unknown,
  prefix = '',
  out: Array<{ path: string; value: string }> = [],
): Array<{ path: string; value: string }> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    Object.entries(value as Record<string, unknown>).forEach(([key, nested]) => {
      flattenBindings(nested, prefix ? `${prefix}.${key}` : key, out);
    });
    return out;
  }
  out.push({ path: prefix, value: value === undefined || value === null ? '' : String(value) });
  return out;
}

function setBindingPath(bindings: Bindings, path: string, nextValue: string): Bindings {
  const parts = path.split('.');
  const clone: Bindings = { ...bindings };
  let cursor: Record<string, unknown> = clone;
  parts.forEach((part, index) => {
    if (index === parts.length - 1) {
      cursor[part] = nextValue;
      return;
    }
    const child = { ...((cursor[part] as Record<string, unknown>) || {}) };
    cursor[part] = child;
    cursor = child;
  });
  return clone;
}

const reviewer = { id: 'sam', name: 'Sam Chen', color: '#0972d3' };

function ScenarioPanel({ scenario }: { scenario: Scenario }) {
  const [content, setContent] = useState(scenario.initialContent);
  const [bindings, setBindings] = useState<Bindings>(scenario.bindings);
  const [threads, setThreads] = useState<CommentThread[]>([]);
  const [tracking, setTracking] = useState(false);
  const flat = useMemo(() => flattenBindings(bindings), [bindings]);
  const shared = scenario.id === 'knowledge';

  return (
    <SpaceBetween size="l">
      <TextContent>
        <p>{scenario.description}</p>
      </TextContent>

      <ColumnLayout columns={scenario.showBindingsEditor ? 2 : 1} variant="text-grid">
        <FormField
          label="Editor"
          description="Feature set is tailored for this product surface."
        >
          <WysiwygEditor
            content={content}
            setContent={setContent}
            bindings={bindings}
            templates={scenario.templates}
            variables={scenario.variables}
            mentions={scenario.mentions}
            wordLimit={scenario.wordLimit}
            features={scenario.features}
            placeholder={scenario.placeholder}
            minHeight={240}
            ariaLabel={`${scenario.title} editor`}
            upload={scenario.features.image === false ? undefined : async (file) => URL.createObjectURL(file)}
            comments={shared ? {
              threads,
              currentUser: reviewer,
              onCreate: (draft) => setThreads((current) => [
                ...current,
                {
                  id: draft.id,
                  quote: draft.quote,
                  resolved: false,
                  messages: [{
                    id: `${draft.id}-1`,
                    authorId: reviewer.id,
                    body: draft.body,
                    createdAt: new Date().toISOString(),
                  }],
                },
              ]),
              onReply: (threadId, message) => setThreads((current) => current.map((thread) => (
                thread.id === threadId
                  ? {
                    ...thread,
                    messages: [...thread.messages, {
                      id: message.id,
                      authorId: reviewer.id,
                      body: message.body,
                      createdAt: new Date().toISOString(),
                    }],
                  }
                  : thread
              ))),
              onResolve: (threadId, resolved) => setThreads((current) => current.map((thread) => (
                thread.id === threadId ? { ...thread, resolved } : thread
              ))),
              onDelete: (threadId) => setThreads((current) => current.filter((thread) => thread.id !== threadId)),
            } : undefined}
            trackChanges={shared ? {
              enabled: tracking,
              currentUser: reviewer,
              onToggle: setTracking,
            } : undefined}
            collaboration={shared ? {
              user: reviewer,
              peers: [{ user: { id: 'alex', name: 'Alex Rivera', color: '#6b4fbb' }, offset: 12 }],
            } : undefined}
          />
        </FormField>

        {scenario.showBindingsEditor ? (
          <FormField label="Live bindings" description="Update merge-field values and watch the preview.">
            <SpaceBetween size="s">
              {flat.map((item) => (
                <FormField key={item.path} label={item.path}>
                  <Input
                    value={item.value}
                    onChange={({ detail }) =>
                      setBindings((prev) => setBindingPath(prev, item.path, detail.value))
                    }
                  />
                </FormField>
              ))}
            </SpaceBetween>
          </FormField>
        ) : null}
      </ColumnLayout>

      <Container
        header={
          <Header
            variant="h2"
            actions={
              <Button
                onClick={() => {
                  navigator.clipboard?.writeText(content);
                }}
              >
                Copy HTML
              </Button>
            }
          >
            Output preview
          </Header>
        }
      >
        <div
          className="demo-preview nodegeeks-react-wysiwyg-content"
          dangerouslySetInnerHTML={{ __html: content || '<p><em>Nothing to preview yet.</em></p>' }}
        />
        <Box margin={{ top: 'm' }} variant="code">
          <pre className="demo-html">{content || '<!-- empty -->'}</pre>
        </Box>
      </Container>
    </SpaceBetween>
  );
}

function CloudscapeDemo() {
  const [activeTab, setActiveTab] = useState<ScenarioId>('ticket');

  return (
    <AppLayout
      navigationHide
      toolsHide
      contentType="default"
      content={
        <ContentLayout
          header={
            <SpaceBetween size="m">
              <Header
                variant="h1"
                description="Cloudscape-hosted demo of nodegeeks-react-wysiwyg-editor across ticket, CRM, knowledge, task, and web-builder surfaces."
                actions={
                  <SpaceBetween direction="horizontal" size="xs">
                    <Button
                      href="https://github.com/NodeGeeks/react-wysiwyg-editor"
                      target="_blank"
                      iconAlign="right"
                      iconName="external"
                    >
                      GitHub
                    </Button>
                    <Button
                      href="https://www.npmjs.com/package/nodegeeks-react-wysiwyg-editor"
                      target="_blank"
                      iconAlign="right"
                      iconName="external"
                    >
                      npm
                    </Button>
                  </SpaceBetween>
                }
              >
                React WYSIWYG Editor demo
              </Header>
              <TextContent>
                <p>
                  Built to drop into Cloudscape apps. Use feature presets like{' '}
                  <Box variant="code">TICKET_EDITOR_FEATURES</Box>,{' '}
                  <Box variant="code">CRM_EDITOR_FEATURES</Box>, and{' '}
                  <Box variant="code">KNOWLEDGE_BASE_EDITOR_FEATURES</Box>, or pass a custom{' '}
                  <Box variant="code">features</Box> map. Theme via CSS variables (
                  <Box variant="code">--wysiwyg-*</Box>).
                </p>
              </TextContent>
            </SpaceBetween>
          }
        >
          <Container>
            <Tabs
              activeTabId={activeTab}
              onChange={({ detail }) => setActiveTab(detail.activeTabId as ScenarioId)}
              tabs={scenarios.map((scenario) => ({
                id: scenario.id,
                label: scenario.title,
                content: <ScenarioPanel key={scenario.id} scenario={scenario} />,
              }))}
            />
          </Container>
          <Box margin={{ top: 'l' }} color="text-body-secondary">
            Local run: <Box variant="code">cd example && npm install && npm run dev</Box>
            {' · '}
            Playgrounds:{' '}
            <Link href="/wysiwyg-editor">execCommand</Link>
            {' / '}
            <Link href="/dom-editor">DOM editor</Link>
            {' · '}
            <Link href="https://github.com/NodeGeeks/react-wysiwyg-editor#readme" external>
              Docs
            </Link>
          </Box>
        </ContentLayout>
      }
    />
  );
}

export default function App() {
  const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || undefined;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<CloudscapeDemo />} />
        <Route path="/wysiwyg-editor" element={<WysiwygPlayground />} />
        <Route path="/dom-editor" element={<DomPlayground />} />
        <Route path="/coverage-harness" element={<CoverageHarness />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
