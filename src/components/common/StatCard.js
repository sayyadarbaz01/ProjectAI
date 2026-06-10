import React from "react";
import { Card, Box, Typography, Skeleton } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import TrendingDownIcon from "@mui/icons-material/TrendingDown";

const StatCard = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendLabel,
  color = "#6366F1",
  loading = false,
}) => {
  const theme = useTheme();
  if (loading) {
    return (
      <Card sx={{ p: 2.5, height: "100%" }}>
        <Skeleton variant="text" width="60%" height={20} />
        <Skeleton variant="text" width="40%" height={40} sx={{ my: 1 }} />
        <Skeleton variant="text" width="80%" height={16} />
      </Card>
    );
  }
  return (
    <Card
      sx={{
        p: 2.5,
        height: "100%",
        position: "relative",
        overflow: "hidden",
        transition: "all 0.3s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: theme.shadows[8],
        },
      }}
    >
      <Box
        sx={{
          position: "absolute",
          top: -20,
          right: -20,
          width: 100,
          height: 100,
          borderRadius: "50%",
          opacity: 0.08,
          background: `radial-gradient(circle, ${color}, transparent)`,
        }}
      />
      <Box
        sx={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          mb: 2,
        }}
      >
        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2.5,
            background: `linear-gradient(135deg, ${color}22, ${color}11)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: `1px solid ${color}22`,
          }}
        >
          {Icon && <Icon sx={{ fontSize: 22, color }} />}
        </Box>
        {trend !== undefined && (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.4,
              px: 1,
              py: 0.4,
              borderRadius: 10,
              bgcolor:
                trend >= 0 ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
            }}
          >
            {trend >= 0 ? (
              <TrendingUpIcon sx={{ fontSize: 14, color: "#10B981" }} />
            ) : (
              <TrendingDownIcon sx={{ fontSize: 14, color: "#EF4444" }} />
            )}
            <Typography
              sx={{
                fontSize: 12,
                fontWeight: 600,
                color: trend >= 0 ? "#10B981" : "#EF4444",
              }}
            >
              {Math.abs(trend)}%
            </Typography>
          </Box>
        )}
      </Box>
      <Typography
        sx={{
          fontSize: 28,
          fontWeight: 800,
          color: "text.primary",
          lineHeight: 1,
          fontFamily: "'Outfit', sans-serif",
          mb: 0.5,
        }}
      >
        {value}
      </Typography>
      <Typography
        sx={{ fontSize: 14, fontWeight: 600, color: "text.primary", mb: 0.25 }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ fontSize: 12, color: "text.secondary" }}>
          {subtitle}
        </Typography>
      )}
      {trendLabel && (
        <Typography sx={{ fontSize: 11, color: "text.disabled", mt: 0.5 }}>
          {trendLabel}
        </Typography>
      )}
    </Card>
  );
};

export default StatCard;
