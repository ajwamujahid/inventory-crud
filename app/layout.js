import './styles.css';

export const metadata = { title: 'Inventory', description: 'Manage your product inventory.' };

export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
