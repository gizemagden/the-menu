import type { Preview } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router-dom';
import { mswLoader } from 'msw-storybook-addon/csf3';
import '../src/index.css';
import { AuthProvider } from '../src/auth';
import { mswHandlers } from './msw-handlers';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
  },
  loaders: [mswLoader()],
  async beforeEach({ msw }) {
    msw.use(...mswHandlers);
    // Stories render signed in because the refresh handler succeeds; override
    // /api/v1/auth/refresh (see signedOutRefreshHandler) to render signed out.
    // Skip onboarding so pages like Home render their own content.
    localStorage.setItem(
      'the-menu:profile',
      JSON.stringify({ businessName: 'Olive & Ember', onboarded: true }),
    );
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <AuthProvider>
          <Story />
        </AuthProvider>
      </MemoryRouter>
    ),
  ],
};

export default preview;
