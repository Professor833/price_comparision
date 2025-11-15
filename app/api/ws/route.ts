import { NextRequest } from 'next/server';
import { getWebSocketManager } from '@/lib/websocket/manager';
import { SUPPORTED_SYMBOLS, SUPPORTED_CURRENCIES } from '@/lib/types';

let wsManagerInitialized = false;

export async function GET(request: NextRequest) {
  try {
    const manager = getWebSocketManager();

    if (!wsManagerInitialized) {
      console.log('[API] Initializing WebSocket manager...');
      await manager.initializeAdapters();

      // Subscribe to all supported symbols and currencies
      manager.subscribeToSymbols(SUPPORTED_SYMBOLS, SUPPORTED_CURRENCIES);

      wsManagerInitialized = true;
      console.log('[API] WebSocket manager initialized');
    }

    // Return current prices and exchange statuses
    const prices = manager.getAllPrices();
    const statuses = manager.getExchangeStatuses();

    return Response.json({
      success: true,
      data: {
        prices,
        statuses,
      },
    });
  } catch (error) {
    console.error('[API] Error:', error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, symbols, currencies } = body;

    const manager = getWebSocketManager();

    if (!wsManagerInitialized) {
      await manager.initializeAdapters();
      wsManagerInitialized = true;
    }

    switch (action) {
      case 'subscribe':
        if (symbols && currencies) {
          manager.subscribeToSymbols(symbols, currencies);
          return Response.json({ success: true, message: 'Subscribed successfully' });
        }
        break;

      case 'unsubscribe':
        if (symbols && currencies) {
          manager.unsubscribeFromSymbols(symbols, currencies);
          return Response.json({ success: true, message: 'Unsubscribed successfully' });
        }
        break;

      case 'status':
        const statuses = manager.getExchangeStatuses();
        return Response.json({ success: true, data: statuses });

      default:
        return Response.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }

    return Response.json(
      { success: false, error: 'Missing required parameters' },
      { status: 400 }
    );
  } catch (error) {
    console.error('[API] Error:', error);
    return Response.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
