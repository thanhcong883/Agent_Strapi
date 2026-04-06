import React from 'react';
import { Button, Box, Typography } from '@strapi/design-system';
import { unstable_useContentManagerContext as useContentManagerContext, useFetchClient } from '@strapi/strapi/admin';
import { Plus } from '@strapi/icons';

const QRCodeButton = () => {
  const { get } = useFetchClient();
  const context = useContentManagerContext() as any;
  const { model, form, document } = context || {};
  
  const [qrUrl, setQrUrl] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  // Identify the model and data
  const modelID = typeof model === 'object' ? model.uid : model;
  const currentValues = form?.values || {};
  const savedValues = document || {};
  const account_id = currentValues.account_id || savedValues.account_id;

  // Only show for the Account content type and if we have an account_id
  if (modelID !== 'api::account.account' || !account_id) {
    return null;
  }

  const handleOpenQR = async () => {
    setLoading(true);
    setQrUrl(null);
    try {
      // Calls our backend proxy which returns a base64 image
      const response = await get(`/agent-chat-box/bot-qr/${account_id}`);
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

// test dev
export default QRCodeButton;
