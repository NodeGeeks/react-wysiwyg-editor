import {
  CRM_EDITOR_FEATURES,
  KNOWLEDGE_BASE_EDITOR_FEATURES,
  NOTES_EDITOR_FEATURES,
  TICKET_EDITOR_FEATURES,
  type EditorFeatures,
  type Template,
  type VariableOption,
} from '../../src';

export type ScenarioId = 'ticket' | 'crm' | 'knowledge' | 'notes' | 'builder';

export interface Scenario {
  id: ScenarioId;
  title: string;
  description: string;
  features: EditorFeatures;
  templates: Template[];
  variables: VariableOption[];
  bindings: Record<string, unknown>;
  initialContent: string;
  placeholder: string;
  showBindingsEditor?: boolean;
}

export const scenarios: Scenario[] = [
  {
    id: 'ticket',
    title: 'Ticket reply',
    description: 'Support / ops reply composer with quote + code for troubleshooting.',
    features: TICKET_EDITOR_FEATURES,
    placeholder: 'Write a reply to the customer…',
    showBindingsEditor: false,
    variables: [],
    templates: [
      {
        name: 'Acknowledge',
        content:
          '<p>Hi {{customer.name}},</p><p>Thanks for reaching out — we\'re looking into <strong>{{ticket.id}}</strong> now.</p><p>We\'ll update you shortly.</p>',
      },
      {
        name: 'Need more info',
        content:
          '<p>Thanks for the details.</p><blockquote>Could you share the exact error message and a screenshot?</blockquote><p>That will help us reproduce the issue faster.</p>',
      },
    ],
    bindings: {
      customer: { name: 'Alex Rivera' },
      ticket: { id: 'TCK-1842', priority: 'High' },
    },
    initialContent:
      '<p>Hi Alex,</p><p>Thanks for reporting this. We reproduced the timeout on checkout and are rolling a fix.</p>',
  },
  {
    id: 'crm',
    title: 'CRM / sales email',
    description: 'Merge-field templates for outreach, proposals, and follow-ups.',
    features: CRM_EDITOR_FEATURES,
    placeholder: 'Compose an email with merge fields…',
    showBindingsEditor: true,
    variables: [
      { label: 'Contact first name', path: 'contact.firstName' },
      { label: 'Contact company', path: 'contact.company' },
      { label: 'Deal amount', path: 'deal.amount' },
      { label: 'Owner name', path: 'owner.name' },
    ],
    templates: [
      {
        name: 'Intro outreach',
        content:
          '<p>Hi {{contact.firstName}},</p><p>I noticed {{contact.company}} is scaling ops this quarter. We help teams like yours close the gap between CRM and delivery.</p><p>Would {{owner.name}} be useful for a 20-minute walkthrough?</p>',
      },
      {
        name: 'Proposal send',
        content:
          '<h2>Proposal for {{contact.company}}</h2><p>Thanks again for the conversation. Attached is pricing for a {{deal.amount}} annual agreement.</p><p>Happy to adjust scope with you and {{owner.name}}.</p>',
      },
    ],
    bindings: {
      contact: { firstName: 'Jordan', company: 'Northwind Logistics' },
      deal: { amount: '$48,000' },
      owner: { name: 'Sam Chen' },
    },
    initialContent: '',
  },
  {
    id: 'knowledge',
    title: 'Knowledge base',
    description: 'Long-form docs with headings, tables, and code samples.',
    features: KNOWLEDGE_BASE_EDITOR_FEATURES,
    placeholder: 'Start writing an article…',
    showBindingsEditor: false,
    variables: [],
    templates: [
      {
        name: 'How-to article',
        content:
          '<h1>How to reset a user password</h1><p>Use this runbook when a customer cannot sign in.</p><h2>Steps</h2><ol><li>Open the customer record</li><li>Choose <strong>Reset password</strong></li><li>Share the temporary link securely</li></ol><h2>CLI alternative</h2><pre class="wysiwyg-code-block" data-language="bash"><code class="language-bash">ops users reset-password --id USER_ID</code></pre>',
      },
    ],
    bindings: {},
    initialContent:
      '<h1>Incident response checklist</h1><p>Use this article during Sev-1 / Sev-2 events.</p><ul><li>Declare the incident channel</li><li>Assign an incident commander</li><li>Capture timeline notes every 15 minutes</li></ul><pre class="wysiwyg-code-block" data-language="bash"><code class="language-bash">ops incident declare --sev 1</code></pre>',
  },
  {
    id: 'notes',
    title: 'Task / ops notes',
    description: 'Compact notes surface for dashboards and task boards.',
    features: NOTES_EDITOR_FEATURES,
    placeholder: 'Add a quick note…',
    showBindingsEditor: false,
    variables: [],
    templates: [],
    bindings: {},
    initialContent: '<p>Follow up with warehouse on delayed shipment <strong>#8821</strong>.</p>',
  },
  {
    id: 'builder',
    title: 'Web builder block',
    description: 'Content block editing for landing pages and microsites.',
    features: {
      ...KNOWLEDGE_BASE_EDITOR_FEATURES,
      variables: true,
      templates: true,
      image: true,
      table: true,
    },
    placeholder: 'Edit this content block…',
    showBindingsEditor: true,
    variables: [
      { label: 'Product name', path: 'product.name' },
      { label: 'CTA label', path: 'cta.label' },
      { label: 'Hero eyebrow', path: 'hero.eyebrow' },
    ],
    templates: [
      {
        name: 'Hero section',
        content:
          '<p><em>{{hero.eyebrow}}</em></p><h1>Operate your business in one place with {{product.name}}</h1><p>Ticketing, CRM, tasks, and knowledge — connected.</p><p><strong>{{cta.label}}</strong></p>',
      },
    ],
    bindings: {
      product: { name: 'NodeGeeks Suite' },
      cta: { label: 'Start free trial' },
      hero: { eyebrow: 'Unified operations platform' },
    },
    initialContent: '',
  },
];
