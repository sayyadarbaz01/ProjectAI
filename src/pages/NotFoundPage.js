import { Box, Typography, Button } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const NotFoundPage = () => {
  const navigate = useNavigate();
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100%',
        textAlign: 'center',
        px: 3,
      }}
    >
      <Typography variant="h1" sx={{ fontSize: 96, fontWeight: 900, mb: 2 }}>
        404
      </Typography>
      <Typography variant="h4" sx={{ mb: 1.5, fontWeight: 700 }}>
        Page not found
      </Typography>
      <Typography sx={{ color: 'text.secondary', mb: 3, maxWidth: 520 }}>
        {
          "The page you're looking for doesn't exist or may have been moved. Use the button below to return to the dashboard."
        }
      </Typography>
      <Button
        variant="contained"
        onClick={() => navigate('/')}
        sx={{ px: 5, py: 1.5, fontWeight: 700 }}
      >
        Go home
      </Button>
    </Box>
  );
};

export default NotFoundPage;
