'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  AppBar,
  Box,
  Button,
  Chip,
  Divider,
  Drawer,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { staffApi } from '@/lib/redux/staffApi';
import { logout, readLastTenantId } from '@/features/auth/staffAuthSlice';
import { isRouteMatch, isStaffRole, navItemsFor } from '@/features/auth/permissions';

const DRAWER_WIDTH = 240;

const drawerPaperSx = {
  '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
} as const;

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppSelector((state) => state.staffAuth.user);
  const tenantId = useAppSelector((state) => state.staffAuth.tenantId);
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const navItems = isStaffRole(user.role) ? navItemsFor(user.role) : [];

  const handleLogout = (): void => {
    const loginTenantId = tenantId ?? readLastTenantId();
    dispatch(logout());
    dispatch(staffApi.util.resetApiState());
    if (loginTenantId) router.replace(`/login/${loginTenantId}`);
  };

  const drawerContent = (
    <Box>
      <Toolbar>
        <Typography variant="h6" noWrap>
          Barber SaaS
        </Typography>
      </Toolbar>
      <Divider />
      <List>
        {navItems.map((item) => (
          <ListItemButton
            key={item.href}
            component={Link}
            href={item.href}
            selected={isRouteMatch(pathname, item.href)}
            onClick={() => setMobileOpen(false)}
          >
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        position="fixed"
        sx={{ width: { md: `calc(100% - ${DRAWER_WIDTH}px)` }, ml: { md: `${DRAWER_WIDTH}px` } }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            aria-label="Abrir menú"
            onClick={() => setMobileOpen(true)}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            ☰
          </IconButton>

          <Box sx={{ flexGrow: 1 }} />

          <Typography variant="body2" noWrap sx={{ mr: 2, maxWidth: { xs: 120, sm: 280 } }}>
            {user.fullName || user.email}
          </Typography>
          <Chip
            label={user.role}
            size="small"
            variant="outlined"
            sx={{ mr: 2, color: 'inherit', borderColor: 'currentColor' }}
          />
          <Button color="inherit" onClick={handleLogout}>
            Cerrar sesión
          </Button>
        </Toolbar>
      </AppBar>

      <Box component="nav" sx={{ width: { md: DRAWER_WIDTH }, flexShrink: { md: 0 } }}>
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={() => setMobileOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ display: { xs: 'block', md: 'none' }, ...drawerPaperSx }}
        >
          {drawerContent}
        </Drawer>
        <Drawer
          variant="permanent"
          open
          sx={{ display: { xs: 'none', md: 'block' }, ...drawerPaperSx }}
        >
          {drawerContent}
        </Drawer>
      </Box>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, p: 3 }}>
        <Toolbar />
        {children}
      </Box>
    </Box>
  );
}