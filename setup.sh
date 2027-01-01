mkdir -p frontend/{public,src/{pages,components/{common,joining,admin},layouts,hooks,context,services,utils,styles}}
mkdir -p backend/src/{accounts/{models,routes,controllers,middleware,validators},workouts/{models,routes,controllers,utils},nutrition/{models,routes,controllers,data},dashboard/{models,routes,controllers},admin/{routes,controllers,middleware},media/{profiles,workouts,meals},config,middleware,utils}
mkdir -p database/data docs scripts
touch frontend/public/{index.html,favicon.ico}
touch frontend/src/pages/{JoiningPage.jsx,HomePage.jsx,DashboardPage.jsx,NotFoundPage.jsx,AdminPage.jsx}
touch frontend/src/components/common/{Navigation.jsx,Button.jsx,Card.jsx,Modal.jsx,LoadingSpinner.jsx}
touch frontend/src/components/joining/{JoiningForm.jsx,StepIndicator.jsx,PersonalizationPreview.jsx,JoiningForm.css}
touch frontend/src/components/admin/{UserTable.jsx,UserStats.jsx,EditUserModal.jsx,DeleteConfirmation.jsx}
touch frontend/src/layouts/{MainLayout.jsx,AuthLayout.jsx,AdminLayout.jsx}
touch frontend/src/hooks/{useAuth.js,useFetch.js,useForm.js,useUser.js}
touch frontend/src/context/{AuthContext.jsx,UserContext.jsx,AdminContext.jsx}
touch frontend/src/services/{api.js,authService.js,userService.js,adminService.js}
touch frontend/src/utils/{validators.js,formatters.js,calculations.js,constants.js}
touch frontend/src/styles/{globals.css,variables.css,animations.css,joining.css}
touch frontend/src/{App.jsx,App.css,index.js}
touch frontend/{package.json,.env.example,.gitignore,README.md,vite.config.js}
touch backend/src/{accounts/models/User.js,accounts/routes/auth.js,accounts/controllers/authController.js,accounts/middleware/auth.js,accounts/validators/userValidator.js,workouts/models/{Workout.js,Exercise.js},workouts/routes/workouts.js,workouts/controllers/workoutController.js,workouts/utils/calculations.js,nutrition/models/{MealPlan.js,Meal.js},nutrition/routes/nutrition.js,nutrition/controllers/nutritionController.js,nutrition/data/mealDatabase.js,dashboard/models/Progress.js,dashboard/routes/dashboard.js,dashboard/controllers/dashboardController.js,admin/routes/admin.js,admin/controllers/adminController.js,admin/middleware/adminAuth.js,media/{profiles,workouts,meals}/.gitkeep,media/upload.js,config/{database.js,env.js,constants.js},middleware/{auth.js,errorHandler.js,validation.js,cors.js},utils/{passwordHash.js,jwt.js,validators.js,logger.js},server.js}
touch backend/{package.json,.env.example,.gitignore,README.md}
touch database/{data/{users.json,exercises.json,meals.json},schema.sql,db.sqlite3,init.js}
touch docs/{API.md,DATABASE.md,SETUP.md,FILE_STRUCTURE.md,DEPLOYMENT.md}
touch scripts/{seedDatabase.js,resetDatabase.js}
touch README.md .gitignore
