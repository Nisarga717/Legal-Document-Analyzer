import { useState } from 'react';
import {
  Box,
  Card,
  CardContent,
  CardHeader,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Chip,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Paper,
} from '@mui/material';
import {
  Description,
  Psychology,
  Warning,
  People,
  Event,
  LocationOn,
  Lightbulb,
  Refresh,
  CheckCircle,
  ExpandMore,
  Visibility,
  Assessment,
  Shield,
} from '@mui/icons-material';
import type { AnalysisData } from '../services/api';
import { formatFileSize } from '../lib/utils';

interface DocumentAnalysisProps {
  fileName: string;
  fileSize: number;
  extractedText: string;
  analysis: AnalysisData | null;
  isAnalyzing: boolean;
  error?: string | null;
  onReanalyze?: () => void;
}

function getRiskColor(score: number): 'success' | 'warning' | 'error' {
  if (score <= 3) return 'success';
  if (score <= 6) return 'warning';
  return 'error';
}

function getRiskLabel(score: number): string {
  if (score <= 3) return 'Low Risk';
  if (score <= 6) return 'Moderate Risk';
  return 'High Risk';
}

export function DocumentAnalysis({
  fileName,
  fileSize,
  extractedText,
  analysis,
  isAnalyzing,
  error,
  onReanalyze,
}: DocumentAnalysisProps) {
  const [showTextPreview, setShowTextPreview] = useState(false);

  const getTextQuality = () => {
    if (!extractedText) return 'No text';
    const length = extractedText.length;
    const words = extractedText.split(/\s+/).filter((word) => word.length > 0).length;
    const averageWordLength = words > 0 ? extractedText.replace(/\s/g, '').length / words : 0;
    const specialChars = (extractedText.match(/[^\w\s]/g) || []).length;
    const specialCharRatio = specialChars / length;

    if (length < 100) return 'Very short';
    if (specialCharRatio > 0.3) return 'Potentially corrupted';
    if (averageWordLength < 2 || averageWordLength > 15) return 'Questionable quality';
    return 'Good quality';
  };

  const wordCount = extractedText
    ? extractedText.split(/\s+/).filter((word) => word.length > 0).length
    : 0;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Document Info Card */}
      <Card>
        <CardHeader avatar={<Description />} title="Document Information" />
        <CardContent>
          <Grid container spacing={2}>
            <Grid size={6}>
              <Typography variant="body2" fontWeight="medium">
                File Name:
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {fileName}
              </Typography>
            </Grid>
            <Grid size={6}>
              <Typography variant="body2" fontWeight="medium">
                File Size:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formatFileSize(fileSize)}
              </Typography>
            </Grid>
            <Grid size={6}>
              <Typography variant="body2" fontWeight="medium">
                Extracted Text Length:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {extractedText.length.toLocaleString()} characters
              </Typography>
            </Grid>
            <Grid size={6}>
              <Typography variant="body2" fontWeight="medium">
                Text Quality:
              </Typography>
              <Chip
                label={getTextQuality()}
                color={
                  getTextQuality() === 'Good quality'
                    ? 'success'
                    : getTextQuality() === 'Potentially corrupted'
                    ? 'error'
                    : 'warning'
                }
                size="small"
              />
            </Grid>
            <Grid size={6}>
              <Typography variant="body2" fontWeight="medium">
                Word Count:
              </Typography>
              <Typography variant="body2" color="text.secondary">
                ~{wordCount.toLocaleString()} words
              </Typography>
            </Grid>
            <Grid size={6}>
              <Typography variant="body2" fontWeight="medium">
                Analysis Status:
              </Typography>
              <Chip
                label={
                  isAnalyzing
                    ? 'Analyzing...'
                    : analysis
                    ? 'Analyzed'
                    : error
                    ? 'Analysis Failed'
                    : 'Pending'
                }
                color={analysis ? 'success' : isAnalyzing ? 'info' : error ? 'error' : 'warning'}
                size="small"
              />
            </Grid>
          </Grid>

          {/* Text Preview Section */}
          {extractedText && (
            <Box sx={{ mt: 2 }}>
              <Button
                startIcon={<Visibility />}
                onClick={() => setShowTextPreview((prev) => !prev)}
                size="small"
                variant="outlined"
              >
                {showTextPreview ? 'Hide' : 'Show'} Extracted Text Preview
              </Button>

              {showTextPreview && (
                <Paper
                  variant="outlined"
                  sx={{
                    mt: 2,
                    p: 2,
                    maxHeight: 300,
                    overflow: 'auto',
                    bgcolor: 'rgba(255, 255, 255, 0.04)',
                    borderColor: 'divider',
                  }}
                >
                  <Typography
                    variant="body2"
                    component="pre"
                    sx={{
                      whiteSpace: 'pre-wrap',
                      fontSize: '0.85rem',
                      color: 'text.primary',
                      fontFamily: 'monospace',
                      m: 0,
                    }}
                  >
                    {extractedText.length > 3000
                      ? `${extractedText.substring(0, 3000)}...\n\n[Preview truncated — showing first 3,000 of ${extractedText.length.toLocaleString()} characters]`
                      : extractedText}
                  </Typography>
                </Paper>
              )}
            </Box>
          )}
        </CardContent>
      </Card>

      {/* AI Analysis Card (always powered by secure server-side Groq API) */}
      <Card>
        <CardHeader
          avatar={<Psychology />}
          title="AI Legal Analysis"
          subheader={
            analysis?.meta?.modelUsed
              ? `Analyzed securely on server via Groq (${analysis.meta.modelUsed})`
              : 'Processed securely on backend via GroqCloud'
          }
          action={
            analysis && (
              <Chip
                icon={<Shield />}
                label={`Risk: ${analysis.riskScore}/10 (${getRiskLabel(analysis.riskScore)})`}
                color={getRiskColor(analysis.riskScore)}
                size="small"
                variant="outlined"
              />
            )
          }
        />
        <CardContent>
          {isAnalyzing ? (
            <Box display="flex" flexDirection="column" alignItems="center" py={5}>
              <CircularProgress size={48} sx={{ mb: 2 }} />
              <Typography variant="h6" gutterBottom>
                Analyzing Document...
              </Typography>
              <Typography variant="body2" color="text.secondary" textAlign="center">
                Parsing PDF text and running structured legal analysis via Groq AI.
                <br />
                Large documents are automatically split into chunks and synthesized.
              </Typography>
            </Box>
          ) : analysis ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {/* Large document chunking / sampling notice */}
              {analysis.meta && analysis.meta.totalChunks > 1 && (
                <Alert severity={analysis.meta.truncated ? 'warning' : 'info'}>
                  {analysis.meta.truncated
                    ? `Large document detected (${analysis.meta.originalCharCount.toLocaleString()} chars). Representative sections (${analysis.meta.chunksProcessed} of ${analysis.meta.totalChunks} chunks) were analyzed to stay within free-tier rate limits. Use Q&A to inspect specific clauses across the full document.`
                    : `Full document analyzed across ${analysis.meta.chunksProcessed} sections and synthesized into one report.`}
                </Alert>
              )}

              {/* Executive Summary */}
              <Paper
                variant="outlined"
                sx={{
                  p: 3,
                  bgcolor: 'rgba(144, 202, 249, 0.08)',
                  borderColor: 'primary.main',
                }}
              >
                <Box display="flex" alignItems="center" mb={1.5}>
                  <Assessment sx={{ color: 'primary.main', mr: 1, fontSize: 24 }} />
                  <Typography variant="h6" color="primary.main">
                    Executive Summary
                  </Typography>
                </Box>
                <Typography variant="body1" sx={{ lineHeight: 1.65 }}>
                  {analysis.summary}
                </Typography>
              </Paper>

              {/* Document Classification */}
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                    <Typography variant="subtitle2" gutterBottom color="primary">
                      Document Type
                    </Typography>
                    <Typography variant="body1" fontWeight="medium">
                      {analysis.documentType || 'Legal Document'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Paper variant="outlined" sx={{ p: 2, height: '100%' }}>
                    <Box display="flex" alignItems="center" mb={0.5}>
                      <LocationOn sx={{ mr: 0.5, fontSize: 18, color: 'primary.main' }} />
                      <Typography variant="subtitle2" color="primary">
                        Jurisdiction
                      </Typography>
                    </Box>
                    <Typography variant="body1" fontWeight="medium">
                      {analysis.jurisdiction || 'Not specified'}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>

              {/* Key Points */}
              <Accordion defaultExpanded>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Box display="flex" alignItems="center">
                    <CheckCircle sx={{ color: 'success.main', mr: 1 }} />
                    <Typography variant="subtitle1" fontWeight="medium">
                      Key Points ({analysis.keyPoints.length})
                    </Typography>
                  </Box>
                </AccordionSummary>
                <AccordionDetails>
                  <List dense>
                    {analysis.keyPoints.map((point, index) => (
                      <ListItem key={index} sx={{ pl: 0, py: 0.75, alignItems: 'flex-start' }}>
                        <ListItemIcon sx={{ minWidth: 32, mt: 0.5 }}>
                          <Box
                            sx={{
                              width: 22,
                              height: 22,
                              bgcolor: 'success.main',
                              color: 'success.contrastText',
                              borderRadius: '50%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 'bold',
                            }}
                          >
                            {index + 1}
                          </Box>
                        </ListItemIcon>
                        <ListItemText primary={point} />
                      </ListItem>
                    ))}
                  </List>
                </AccordionDetails>
              </Accordion>

              {/* Legal Issues */}
              {analysis.legalIssues.length > 0 && (
                <Accordion defaultExpanded={analysis.riskScore >= 6}>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box display="flex" alignItems="center">
                      <Warning sx={{ color: 'warning.main', mr: 1 }} />
                      <Typography variant="subtitle1" fontWeight="medium">
                        Legal Issues & Risks ({analysis.legalIssues.length})
                      </Typography>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <List dense>
                      {analysis.legalIssues.map((issue, index) => (
                        <ListItem key={index} sx={{ pl: 0, py: 0.75, alignItems: 'flex-start' }}>
                          <ListItemIcon sx={{ minWidth: 32, mt: 0.5 }}>
                            <Warning sx={{ color: 'warning.main', fontSize: 20 }} />
                          </ListItemIcon>
                          <ListItemText primary={issue} />
                        </ListItem>
                      ))}
                    </List>
                  </AccordionDetails>
                </Accordion>
              )}

              {/* Recommendations */}
              {analysis.recommendations.length > 0 && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Box display="flex" alignItems="center">
                      <Lightbulb sx={{ color: 'info.main', mr: 1 }} />
                      <Typography variant="subtitle1" fontWeight="medium">
                        Recommendations ({analysis.recommendations.length})
                      </Typography>
                    </Box>
                  </AccordionSummary>
                  <AccordionDetails>
                    <List dense>
                      {analysis.recommendations.map((rec, index) => (
                        <ListItem key={index} sx={{ pl: 0, py: 0.75, alignItems: 'flex-start' }}>
                          <ListItemIcon sx={{ minWidth: 32, mt: 0.5 }}>
                            <Lightbulb sx={{ color: 'info.main', fontSize: 20 }} />
                          </ListItemIcon>
                          <ListItemText primary={rec} />
                        </ListItem>
                      ))}
                    </List>
                  </AccordionDetails>
                </Accordion>
              )}

              {/* Parties & Dates */}
              {(analysis.parties.length > 0 || analysis.dates.length > 0) && (
                <Accordion>
                  <AccordionSummary expandIcon={<ExpandMore />}>
                    <Typography variant="subtitle1" fontWeight="medium">
                      Parties & Important Dates
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Grid container spacing={3}>
                      {analysis.parties.length > 0 && (
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box display="flex" alignItems="center" mb={1.5}>
                            <People sx={{ mr: 1, color: 'primary.main' }} />
                            <Typography variant="subtitle2">Parties Involved</Typography>
                          </Box>
                          <Box display="flex" flexWrap="wrap" gap={1}>
                            {analysis.parties.map((party, index) => (
                              <Chip key={index} label={party} variant="outlined" color="primary" size="small" />
                            ))}
                          </Box>
                        </Grid>
                      )}
                      {analysis.dates.length > 0 && (
                        <Grid size={{ xs: 12, md: 6 }}>
                          <Box display="flex" alignItems="center" mb={1.5}>
                            <Event sx={{ mr: 1, color: 'secondary.main' }} />
                            <Typography variant="subtitle2">Important Dates</Typography>
                          </Box>
                          <Box display="flex" flexWrap="wrap" gap={1}>
                            {analysis.dates.map((date, index) => (
                              <Chip key={index} label={date} variant="outlined" color="secondary" size="small" />
                            ))}
                          </Box>
                        </Grid>
                      )}
                    </Grid>
                  </AccordionDetails>
                </Accordion>
              )}

              {onReanalyze && (
                <Box sx={{ mt: 1 }}>
                  <Button
                    onClick={onReanalyze}
                    variant="outlined"
                    startIcon={<Refresh />}
                    fullWidth
                    disabled={isAnalyzing}
                  >
                    Re-analyze Document
                  </Button>
                </Box>
              )}
            </Box>
          ) : (
            <Box textAlign="center" py={3}>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                No analysis available for this document yet.
              </Typography>
              {onReanalyze && (
                <Button onClick={onReanalyze} variant="contained" startIcon={<Psychology />}>
                  Run AI Analysis
                </Button>
              )}
            </Box>
          )}

          {error && (
            <Alert severity="error" sx={{ mt: 2 }}>
              <Typography variant="body2" fontWeight="medium">
                Analysis Error
              </Typography>
              {error}
            </Alert>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}
