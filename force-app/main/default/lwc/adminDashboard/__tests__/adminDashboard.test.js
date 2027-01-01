import { createElement } from '@lwc/engine-dom';
import AdminDashboard from 'c/adminDashboard';

jest.mock('@salesforce/apex/ReportController.getReport', () => ({
    default: jest.fn().mockResolvedValue({ status: [], category: [] })
}), { virtual: true });

const flushPromises = async () => Promise.resolve();

describe('c-admin-dashboard', () => {
    afterEach(() => {
        // The jsdom instance is shared across test cases in a single file so reset the DOM
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('shows Overview first and opens each admin page from navigation', async () => {
        const element = createElement('c-admin-dashboard', {
            is: AdminDashboard
        });
        document.body.appendChild(element);

        expect(element.shadowRoot.querySelector('.topbar h1').textContent).toBe('Dashboard Overview');
        expect(element.shadowRoot.querySelectorAll('[data-section]')).toHaveLength(1);

        element.shadowRoot.querySelector('[data-target="reports"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelector('.topbar h1').textContent).toBe('Analytics & Reports');
        expect(element.shadowRoot.querySelectorAll('[data-section]')).toHaveLength(1);

        element.shadowRoot.querySelector('[data-target="orders"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelector('.topbar h1').textContent).toBe('Order Management');

        element.shadowRoot.querySelector('[data-target="products"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelector('.topbar h1').textContent).toBe('Products & Stock');

        element.shadowRoot.querySelector('[data-target="customers"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelector('.topbar h1').textContent).toBe('Customer Management');

        element.shadowRoot.querySelector('[data-target="overview"]').click();
        await flushPromises();
        expect(element.shadowRoot.querySelector('.topbar h1').textContent).toBe('Dashboard Overview');
    });
});
