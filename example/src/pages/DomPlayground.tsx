import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ModernEditorComponent } from '../../../src';
import '../../../src/styles.css';

export default function DomPlayground() {
  const [content, setContent] = useState('');
  const [bindings, setBindings] = useState({
    user: {
      firstName: 'John',
      email: 'john@example.com',
      role: 'Member',
    },
    company: {
      name: 'TechCorp',
    },
  });

  const templates = [
    {
      name: 'Welcome Email',
      content: `
        <h1>Welcome {{user.firstName}}!</h1>
        <p>We're excited to have you join us at {{company.name}}.</p>
        <p>Your account details:</p>
        <ul>
          <li>Username: {{user.email}}</li>
          <li>Role: {{user.role}}</li>
        </ul>
      `,
    },
  ];

  const update = (path: string[], value: string) => {
    setBindings((prev) => {
      const next = structuredClone(prev);
      let cursor: Record<string, unknown> = next;
      for (let i = 0; i < path.length - 1; i++) {
        cursor = cursor[path[i]] as Record<string, unknown>;
      }
      cursor[path[path.length - 1]] = value;
      return next;
    });
  };

  return (
    <div style={{ padding: 24, maxWidth: 960, margin: '0 auto' }}>
      <p><Link to="/">← Cloudscape demo</Link></p>
      <h1>DOM-based WYSIWYG Editor Example</h1>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <input placeholder="First Name" value={bindings.user.firstName} onChange={(e) => update(['user', 'firstName'], e.target.value)} />
        <input placeholder="Email" value={bindings.user.email} onChange={(e) => update(['user', 'email'], e.target.value)} />
        <input placeholder="Role" value={bindings.user.role} onChange={(e) => update(['user', 'role'], e.target.value)} />
        <input placeholder="Company Name" value={bindings.company.name} onChange={(e) => update(['company', 'name'], e.target.value)} />
      </div>
      <ModernEditorComponent
        content={content}
        setContent={setContent}
        templates={templates}
        bindings={bindings}
        debug
      />
      <h3>Content Output</h3>
      <pre>{content}</pre>
    </div>
  );
}
