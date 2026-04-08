import React from 'react';
import { Button, Box, Typography } from '@strapi/design-system';
import { useFetchClient } from '@strapi/strapi/admin';
import { Plus } from '@strapi/icons';

/**
 * The ACTUAL content of the side panel.
 * Using a separate component ensures React hooks (useState, useEffect) work correctly.
 */
const QRCodeButtonContent = ({ accountId }: { accountId: string }) => {
  const { get } = useFetchClient();
  const [qrUrl, setQrUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const handleOpenQR = async () => {
    setLoading(true);
    setQrUrl(null);
    try {
      // Calls our backend proxy which returns a base64 image
      const response = await get(`/agent-chat-box/bot-qr/${accountId}`);
      if (response?.data?.image) {
        setQrUrl(response.data.image);
      }
    } catch (err) {
      console.error('QRCodeButton - Error fetching QR:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box marginTop={2} padding={2} background="neutral100" hasRadius shadow="tableShadow">
      <Button
        variant="success"
        fullWidth
        onClick={handleOpenQR}
        loading={loading}
        startIcon={<Plus />}
        style={{ backgroundColor: '#25D366', borderColor: '#128C7E' }}
      >
        logic qr
      </Button>
      
      {qrUrl && (
        <Box marginTop={4} padding={2} background="white" hasRadius borderStyle="solid" borderWidth="1px" borderColor="neutral200">
          <Typography variant="pi" fontWeight="bold" textColor="neutral600" style={{ display: 'block', marginBottom: '8px' }}>
            QR Code Detected
          </Typography>
          <img 
            src={qrUrl} 
            alt="Bot QR Code" 
            style={{ width: '100%', height: 'auto', borderRadius: '4px' }}
          />
        </Box>
      )}
    </Box>
  );
};

/**
 * The Side Panel Provider for Strapi 5.
 * Strapi 5's addEditViewSidePanel expects a component in the array
 * that returns an object: { title: string, content: ReactNode }.
 */
const QRCodeButton = ({ document, model }: any) => {
  // 1. Identify the model (Strapi 5 provides the UID directly in 'model')
  const modelID = typeof model === 'object' ? model.uid : model;
  
  // 2. Identify the account_id from the document props
  // Strapi 5 'document' contains the fields of the record
  const accountId = document?.account_id;

  // Only show for the Account content type and if we have an account_id
  if (modelID !== 'api::account.account' || !accountId) {
    return null;
  }

  // Return the configuration object REQUIRED by Strapi 5
  return {
    title: 'Bot Actions',
    content: <QRCodeButtonContent accountId={accountId} />,
  };
};

export default QRCodeButton;
